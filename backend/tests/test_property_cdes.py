"""CDE association contract tests without a live database."""
import pytest
from fastapi import Request
from fastapi.testclient import TestClient
from bento_sts.sts import app
from bento_sts.dependencies import get_mdb
from bento_sts.cdes import PROPERTY_CDES_QUERY

@pytest.fixture
def context():
    class Reader:
        rows = [dict(CDECode='16979765', CDEVersion='1', CDEFullName='Research Activity Study Design Type')]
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

def test_metadata_and_exact_property_scope(context):
    client, reader = context
    response = client.get('/v2/model/PSDC/version/1.0.0/node/study/property/study_design/cdes')
    assert response.status_code == 200
    assert response.json() == [dict(type='CDE', **reader.rows[0])]
    assert reader.calls == [(PROPERTY_CDES_QUERY, dict(model='PSDC', version='1.0.0', node='study', property='study_design'))]

def test_empty_is_distinct_from_missing_model(context):
    client, reader = context
    reader.rows = [dict(CDECode=None, CDEVersion=None, CDEFullName=None)]
    assert client.get('/v2/model/A/version/1/node/study/property/study_design/cdes').json() == []
    reader.rows = []
    assert client.get('/v2/model/A/version/1/node/study/property/study_design/cdes').status_code == 404

def test_incomplete_cde_is_not_silently_dropped(context):
    client, reader = context
    reader.rows = [dict(CDECode=None, CDEVersion='1', CDEFullName='Malformed CDE')]
    response = client.get('/v2/model/A/version/1/node/study/property/study_design/cdes')
    assert response.status_code == 503
    assert response.json() == {'detail': 'Property CDE associations are temporarily unavailable.'}

def test_database_failure_is_generic(context):
    client, reader = context
    def fail(*args, **kwargs): raise RuntimeError('private connection information')
    reader.get_with_statement = fail
    response = client.get('/v2/model/A/version/1/node/study/property/study_design/cdes')
    assert response.status_code == 503
    assert 'private' not in response.text
