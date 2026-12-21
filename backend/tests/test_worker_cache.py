"""Worker invalidation tests using independent spawned processes, without Neo4j."""

import multiprocessing
import os
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from unittest.mock import patch

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from bento_sts.dependencies import get_mdb
from bento_sts.mdb import MDBReader
from bento_sts.routers.admin import router


def make_reader():
    with patch('bento_sts.mdb.GraphDatabase.driver'):
        return MDBReader(uri='bolt://cache-test:7687', user='test', password='unused')


def worker_main(marker, connection):
    os.environ['STS_CACHE_GENERATION_FILE'] = marker
    reader = make_reader()
    value = 'old'
    calls = 0

    def query(*args, **kwargs):
        nonlocal calls
        calls += 1
        return [value]

    reader._execute_query = query
    app = FastAPI()
    app.include_router(router, prefix='/v2')
    app.dependency_overrides[get_mdb] = lambda: reader
    try:
        with TestClient(app) as client:
            connection.send(os.getpid())
            while True:
                command = connection.recv()
                if command == 'stop':
                    return
                if command == 'read':
                    connection.send((reader.get_with_statement('query'), calls))
                elif command == 'update':
                    value = 'new'
                    connection.send('updated')
                elif command == 'clear':
                    response = client.get('/v2/admin/cache/clear')
                    connection.send((response.status_code, response.json()))
    finally:
        reader.close()
        connection.close()


@pytest.fixture
def marker(tmp_path, monkeypatch):
    path = tmp_path / 'cache.generation'
    monkeypatch.setenv('STS_CACHE_GENERATION_FILE', str(path))
    return path


def receive(pipe):
    assert pipe.poll(20), 'Worker did not respond within 20 seconds'
    return pipe.recv()


def test_one_endpoint_clear_invalidates_four_processes_local(marker):
    ctx = multiprocessing.get_context('spawn')
    workers = []
    try:
        for _ in range(4):
            parent, child = ctx.Pipe()
            process = ctx.Process(target=worker_main, args=(str(marker), child))
            process.start()
            child.close()
            workers.append((process, parent))
        assert len({receive(pipe) for _, pipe in workers}) == 4
        for _, pipe in workers:
            pipe.send('read')
            assert receive(pipe) == (['old'], 1)
            pipe.send('update')
            assert receive(pipe) == 'updated'
            pipe.send('read')
            assert receive(pipe) == (['old'], 1)
        # Exactly one HTTP clear, handled by just one process.
        workers[0][1].send('clear')
        assert receive(workers[0][1]) == (200, {'status': 'cache cleared'})
        for _, pipe in workers:
            pipe.send('read')
            assert receive(pipe) == (['new'], 2)
            pipe.send('read')
            assert receive(pipe) == (['new'], 2)
        # Concurrent clear publications must not corrupt the marker.
        for _, pipe in workers:
            pipe.send('clear')
        for _, pipe in workers:
            assert receive(pipe) == (200, {'status': 'cache cleared'})
        for _, pipe in workers:
            pipe.send('read')
            assert receive(pipe) == (['new'], 3)
    finally:
        for process, pipe in workers:
            if process.is_alive():
                pipe.send('stop')
            process.join(5)
            if process.is_alive():
                process.terminate()
                process.join(5)
            pipe.close()


def test_inflight_query_cannot_repopulate_after_clear_local(marker):
    reader, other = make_reader(), make_reader()
    started, release = Event(), Event()

    def slow_query(*args, **kwargs):
        started.set()
        assert release.wait(5)
        return ['old']

    reader._execute_query = slow_query
    with ThreadPoolExecutor() as pool:
        pending = pool.submit(reader.get_with_statement, 'query')
        try:
            assert started.wait(5)
            other.clear_cache()
        finally:
            release.set()
        assert pending.result(timeout=5) == ['old']
    assert not reader._cache
    reader._execute_query = lambda *args, **kwargs: ['new']
    assert reader.get_with_statement('query') == ['new']


def test_clear_failure_does_not_report_success_local(marker):
    reader = make_reader()
    app = FastAPI()
    app.include_router(router, prefix='/v2')
    app.dependency_overrides[get_mdb] = lambda: reader
    with patch('bento_sts.mdb.os.replace', side_effect=PermissionError('read-only')):
        with TestClient(app, raise_server_exceptions=False) as client:
            assert client.get('/v2/admin/cache/clear').status_code == 500
    assert list(marker.parent.iterdir()) == []


def test_configured_marker_does_not_resolve_tempdir_local(marker):
    with patch('bento_sts.mdb.tempfile.gettempdir', side_effect=FileNotFoundError):
        assert make_reader()._cache_generation_file == marker


@pytest.mark.parametrize('configured_path', [None, ''])
def test_default_marker_tempdir_failure_and_recovery_local(tmp_path, monkeypatch, configured_path):
    if configured_path is None:
        monkeypatch.delenv('STS_CACHE_GENERATION_FILE', raising=False)
    else:
        monkeypatch.setenv('STS_CACHE_GENERATION_FILE', configured_path)
    with patch('bento_sts.mdb.tempfile.gettempdir', side_effect=FileNotFoundError('no writable tempdir')):
        reader = make_reader()
        with patch.object(reader, '_execute_query', return_value=['new']) as execute:
            assert reader.get_with_statement('query') == ['new']
            assert reader.get_with_statement('query') == ['new']
            assert execute.call_count == 2
            assert not reader._cache
        with pytest.raises(FileNotFoundError):
            reader.clear_cache()
    with patch('bento_sts.mdb.tempfile.gettempdir', return_value=str(tmp_path)):
        reader.clear_cache()
        assert (tmp_path / 'sts-cache.generation').is_file()
        with patch.object(reader, '_execute_query', return_value=['recovered']) as execute:
            assert reader.get_with_statement('query') == ['recovered']
            assert reader.get_with_statement('query') == ['recovered']
            assert execute.call_count == 1


def test_marker_failure_warns_once_per_outage_local(marker, caplog):
    reader = make_reader()
    with patch.object(reader, '_execute_query', return_value=['new']) as execute:
        # Verify both initial failure and failure after a successful recovery.
        for outage in range(2):
            with patch('pathlib.Path.read_text', side_effect=PermissionError('denied')):
                for _ in range(3):
                    assert reader.get_with_statement('query') == ['new']
                assert not reader._cache
            warnings = [record for record in caplog.records
                        if 'marker unavailable' in record.getMessage()]
            assert len(warnings) == outage + 1
            assert reader.get_with_statement('query') == ['new']
            assert reader.get_with_statement('query') == ['new']
        assert execute.call_count == 8


def test_deleted_marker_invalidates_idle_worker_local(marker):
    reader, other = make_reader(), make_reader()
    reader._execute_query = lambda *args, **kwargs: ['old']
    reader.get_with_statement('query')
    other.clear_cache()
    marker.unlink()
    with patch.object(reader, '_execute_query', return_value=['new']) as execute:
        assert reader.get_with_statement('query') == ['new']
        assert reader.get_with_statement('query') == ['new']
        assert execute.call_count == 1


@pytest.mark.parametrize('failure', [PermissionError('denied'), OSError('I/O error')])
def test_marker_read_failure_does_not_serve_cached_data_local(marker, failure):
    reader = make_reader()
    reader._execute_query = lambda *args, **kwargs: ['old']
    reader.get_with_statement('query')
    with patch('pathlib.Path.read_text', side_effect=failure):
        with patch.object(reader, '_execute_query', return_value=['new']) as execute:
            assert reader.get_with_statement('query') == ['new']
            assert reader.get_with_statement('query') == ['new']
            assert execute.call_count == 2
            assert not reader._cache


@pytest.mark.parametrize('content', [b'\xff', b'not-a-generation', b''])
def test_malformed_marker_bypasses_cache_local(marker, content):
    reader = make_reader()
    reader._execute_query = lambda *args, **kwargs: ['old']
    reader.get_with_statement('query')
    marker.write_bytes(content)
    with patch.object(reader, '_execute_query', return_value=['new']) as execute:
        assert reader.get_with_statement('query') == ['new']
        assert reader.get_with_statement('query') == ['new']
        assert execute.call_count == 2
        assert not reader._cache
    reader.clear_cache()
    with patch.object(reader, '_execute_query', return_value=['recovered']) as execute:
        assert reader.get_with_statement('query') == ['recovered']
        assert reader.get_with_statement('query') == ['recovered']
        assert execute.call_count == 1


def test_missing_unwritable_marker_bypasses_cache_local(marker):
    reader = make_reader()
    with patch('bento_sts.mdb.os.replace', side_effect=PermissionError):
        with patch.object(reader, '_execute_query', return_value=['new']) as execute:
            assert reader.get_with_statement('query') == ['new']
            assert reader.get_with_statement('query') == ['new']
            assert execute.call_count == 2
            assert not reader._cache
    assert not marker.exists()


def test_cache_hits_parameters_empty_and_errors_local(marker):
    reader = make_reader()
    with patch.object(reader, '_execute_query', return_value=[]) as execute:
        first = reader.get_with_statement('query', {'b': 2, 'a': 1}, False)
        assert reader.get_with_statement('query', {'a': 1, 'b': 2}, False) is first
        assert execute.call_count == 1
        reader.get_with_statement('query', {'a': 3}, False)
        reader.get_with_statement('query', {'a': 3}, True)
        assert execute.call_count == 3
    with patch.object(reader, '_execute_query', side_effect=HTTPException(404)) as execute:
        for _ in range(2):
            with pytest.raises(HTTPException):
                reader.get_with_statement('missing')
        assert execute.call_count == 2
    other = make_reader()
    other.clear_cache()
    with patch.object(reader, '_execute_query', return_value=['new']) as execute:
        assert reader.get_with_statement('query', {'a': 1, 'b': 2}, False) == ['new']
        assert execute.call_count == 1
