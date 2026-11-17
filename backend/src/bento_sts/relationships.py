"""Read model relationships and their actual directed endpoints."""
from fastapi import HTTPException
from .pymodels import RelationshipResponse

RELATIONSHIPS_QUERY = '''
MATCH (m:model {name:$model, version:$version})
OPTIONAL MATCH (r:relationship {model:$model, version:$version})
OPTIONAL MATCH (r)-[:has_src]->(s:node {model:$model, version:$version})
OPTIONAL MATCH (r)-[:has_dst]->(t:node {model:$model, version:$version})
RETURN r.nanoid AS nanoid, r.handle AS handle, r.multiplicity AS multiplicity,
       s.handle AS source, t.handle AS target
ORDER BY source, target, handle, nanoid
'''


def get_relationships(reader, model, version):
    try:
        rows = reader.get_with_statement(
            RELATIONSHIPS_QUERY, {'model': model, 'version': version}, raise_on_empty=False)
        if not rows:
            raise HTTPException(status_code=404, detail='Model version not found.')
        if len(rows) == 1 and all(rows[0][key] is None for key in ('nanoid', 'handle', 'source', 'target')):
            return []
        return [RelationshipResponse(model=model, version=version, **dict(row)) for row in rows]
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail='Model relationships are temporarily unavailable.') from None
