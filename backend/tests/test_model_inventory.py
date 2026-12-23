"""HTTP contract checks; real Cypher verification is run separately against Neo4j."""
import pytest
from fastapi.testclient import TestClient
from fastapi import HTTPException
from bento_sts.sts import app
from bento_sts import dependencies
from bento_sts.pymodels import Model
from bento_sts.routers.models import COUNTED_INVENTORY, DEFAULT_INVENTORY


def row(version='1.0', name='C3DC', **extra):
    return {'model': dict(name=name, handle=name, version=version,
                         nanoid=name + version, is_latest_version=True, **extra),
            'nodes': 2, 'properties': 3, 'relationships': 0}


@pytest.fixture
def inventory(monkeypatch):
    class Reader:
        rows = [row('2.0'), row()]
        error = None
        calls = []
        def get_with_statement(self, query, params):
            self.calls.append(query)
            if self.error:
                raise self.error
            if 'RETURN count(n0)' in query:
                return [{'count': len(self.rows)}]
            return self.rows
    reader = Reader()
    monkeypatch.setattr(dependencies, 'mdb', reader)
    return TestClient(app), reader


def test_default_compatibility_and_modes(inventory):
    client, reader = inventory
    result = client.get('/v2/models/').json()
    assert [m['version'] for m in result] == ['1.0', '2.0']
    for actual, original in zip(result, reversed(reader.rows)):
        assert {k: v for k, v in actual.items() if k != 'full_name'} == Model(**original['model']).model_dump(mode='json')
        assert actual['full_name'] is None
    assert reader.calls == [DEFAULT_INVENTORY]
    assert client.get('/v2/models/?include_counts=false').json() == result
    counted = client.get('/v2/models/?include_counts=true').json()
    assert counted[0]['counts'] == {'nodes': 2, 'properties': 3, 'relationships': 0}
    assert reader.calls[-1] == COUNTED_INVENTORY
    assert client.get('/v2/models/count').json() == 2
    assert 'full_name' not in Model.model_fields


@pytest.mark.parametrize('mode', ['false', 'true'])
def test_pagination_and_empty(inventory, mode):
    client, reader = inventory
    base = '/v2/models/?include_counts=' + mode
    assert client.get(base + '&skip=1&limit=1').json()[0]['version'] == '2.0'
    assert len(client.get(base + '&limit=0').json()) == 2
    assert client.get(base + '&skip=2').status_code == 404
    reader.rows = []
    assert client.get(base).status_code == 404


@pytest.mark.parametrize('query', ['skip=-1', 'limit=-1', 'include_counts=wat', 'skip=9223372036854775808'])
def test_invalid_query(inventory, query):
    client, reader = inventory
    assert client.get('/v2/models/?' + query).status_code == 422
    assert reader.calls == []


def test_names_and_zero_counts(inventory):
    client, reader = inventory
    reader.rows = [row(full_name='Stored name'), row(name='UNKNOWN')]
    for r in reader.rows:
        r.update(nodes=0, properties=0, relationships=0)
    result = client.get('/v2/models/?include_counts=true').json()
    assert [m['full_name'] for m in result] == ['Stored name', None]
    assert all(m['counts'] == dict(nodes=0, properties=0, relationships=0) for m in result)


@pytest.mark.parametrize('bad', ['negative', 'null', 'fraction', 'failure'])
def test_data_failure_is_not_zero(inventory, bad):
    client, reader = inventory
    if bad == 'negative': reader.rows[0]['nodes'] = -1
    if bad == 'null': reader.rows[0]['nodes'] = None
    if bad == 'fraction': reader.rows[0]['nodes'] = 1.5
    if bad == 'failure': reader.error = RuntimeError('secret database information')
    response = client.get('/v2/models/?include_counts=true')
    assert response.status_code == 503
    assert response.json() == {'detail': 'Model statistics unavailable.'}


@pytest.mark.parametrize('field', ['name', 'version'])
@pytest.mark.parametrize('value', [None, '', '   '])
def test_counted_mode_rejects_missing_identity(inventory, field, value):
    client, reader = inventory
    reader.rows = [row()]
    reader.rows[0]['model'][field] = value
    response = client.get('/v2/models/?include_counts=true')
    assert response.status_code == 503
    assert response.json() == {'detail': 'Model statistics unavailable.'}
    assert client.get('/v2/models/').json()[0][field] == value


@pytest.mark.parametrize('query', ['', '?include_counts=false'])
def test_default_query_errors_are_unchanged(inventory, query):
    client, reader = inventory
    reader.error = RuntimeError('original error')
    with pytest.raises(RuntimeError, match='original error'):
        client.get('/v2/models/' + query)


@pytest.mark.parametrize('mode', ['false', 'true'])
def test_reader_not_found_is_preserved(inventory, mode):
    client, reader = inventory
    reader.error = HTTPException(status_code=404, detail='Not found.')
    response = client.get('/v2/models/?include_counts=' + mode)
    assert response.status_code == 404
    assert response.json() == {'detail': 'Not found.'}


def test_openapi(inventory):
    client, _ = inventory
    schema = client.get('/openapi.json').json()
    operation = schema['paths']['/v2/models/']['get']
    assert operation['responses']['503']['description'] == 'Model statistics unavailable.'
    assert any(p['name'] == 'include_counts' and p['schema']['default'] is False for p in operation['parameters'])
    assert 'counts' in schema['components']['schemas']['ModelWithCounts']['required']
    assert 'counts' not in schema['components']['schemas']['ModelInfo']['properties']


@pytest.mark.parametrize('mode', ['false', 'true'])
def test_full_names_come_only_from_mdb(inventory, mode):
    client, reader = inventory
    reader.rows = [row(name='CTDC'), row(name='mCODE', full_name=None),
                   row(name='SDM', full_name='CRDC Submission Model'),
                   row(name='CUSTOM', full_name='Registry-provided name')]
    result = {m['name']: m['full_name'] for m in client.get('/v2/models/?include_counts=' + mode).json()}
    assert result == {'CTDC': None, 'mCODE': None, 'SDM': 'CRDC Submission Model',
                      'CUSTOM': 'Registry-provided name'}
