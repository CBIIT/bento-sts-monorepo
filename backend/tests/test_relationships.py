"""Relationship contract tests without a live database."""
import pytest
from fastapi import Request
from fastapi.testclient import TestClient
from bento_sts.sts import app
from bento_sts.dependencies import get_mdb
from bento_sts.relationships import RELATIONSHIPS_QUERY

@pytest.fixture
def context():
    class Reader:
        rows = [dict(nanoid='r1', handle='belongs_to', source='study', target='program', multiplicity='many_to_one')]
        calls = []
        def get_with_statement(self, query, params, raise_on_empty=True):
            self.calls.append((query, params))
            return self.rows
    reader = Reader()
    def override(request: Request): request.state.mdb = reader
    app.dependency_overrides[get_mdb] = override
    try:
        with TestClient(app) as client: yield client, reader
    finally: app.dependency_overrides.pop(get_mdb, None)

def test_direction_multiplicity_and_version_scope(context):
    client, reader = context
    response = client.get('/v2/model/PSDC/version/1.0.0/relationships')
    assert response.status_code == 200
    assert response.json() == [dict(type='Relationship', model='PSDC', version='1.0.0', **reader.rows[0])]
    assert reader.calls == [(RELATIONSHIPS_QUERY, dict(model='PSDC', version='1.0.0'))]

def test_empty_is_distinct_from_missing_model(context):
    client, reader = context
    reader.rows = [dict(nanoid=None, handle=None, source=None, target=None, multiplicity=None)]
    assert client.get('/v2/model/A/version/1/relationships').json() == []
    reader.rows = []
    assert client.get('/v2/model/A/version/1/relationships').status_code == 404

def test_incomplete_relationship_is_not_silently_dropped(context):
    client, reader = context
    reader.rows = [dict(nanoid='r1', handle='belongs_to', source='study', target=None, multiplicity=None)]
    response = client.get('/v2/model/A/version/1/relationships')
    assert response.status_code == 503
    assert response.json() == {'detail': 'Model relationships are temporarily unavailable.'}

def test_database_failure_is_generic(context):
    client, reader = context
    def fail(*args, **kwargs): raise RuntimeError('private connection information')
    reader.get_with_statement = fail
    response = client.get('/v2/model/A/version/1/relationships')
    assert response.status_code == 503
    assert 'private' not in response.text
