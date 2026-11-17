"""CDE associations are explicit concept mappings, never name matches."""
from fastapi import HTTPException
from .pymodels import CDE

PROPERTY_CDES_QUERY = '''
MATCH (:node {model:$model, version:$version, handle:$node})-[:has_property]->(p:property {handle:$property})
OPTIONAL MATCH (p)-[:has_concept]->(:concept)<-[:represents]-(c:term)
WHERE toLower(c.origin_name) CONTAINS 'cadsr'
RETURN DISTINCT c.origin_id AS CDECode, c.origin_version AS CDEVersion, c.value AS CDEFullName
ORDER BY CDECode, CDEVersion, CDEFullName
'''


def get_property_cdes(reader, model, version, node, property):
    try:
        rows = reader.get_with_statement(PROPERTY_CDES_QUERY,
            dict(model=model, version=version, node=node, property=property), raise_on_empty=False)
        if not rows:
            raise HTTPException(status_code=404, detail='Property not found.')
        if len(rows) == 1 and all(rows[0][key] is None for key in ('CDECode', 'CDEVersion', 'CDEFullName')):
            return []
        return [CDE(**dict(row)) for row in rows]
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail='Property CDE associations are temporarily unavailable.') from None
