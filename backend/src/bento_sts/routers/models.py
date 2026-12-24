from fastapi import APIRouter, Depends, Request, HTTPException
from typing import List
from functools import cmp_to_key
from ..dependencies import paging_params
from ..pymodels import ModelInfo, ModelWithCounts
from ..utility.version_utils import model_version_compare

router = APIRouter(
    prefix="/models",
    tags=["models"],
    )


# Count each entity type separately to avoid multiplying counts through joins.
COUNTED_INVENTORY = """
CALL {
  MATCH (n:node)
  WITH n.model AS name, n.version AS version, count(*) AS total
  RETURN collect({name: name, version: version, total: total}) AS node_counts
}
CALL {
  MATCH (p:property)
  WITH p.model AS name, p.version AS version, count(*) AS total
  RETURN collect({name: name, version: version, total: total}) AS property_counts
}
CALL {
  MATCH (r:relationship)
  WITH r.model AS name, r.version AS version, count(*) AS total
  RETURN collect({name: name, version: version, total: total}) AS relationship_counts
}
MATCH (m:model)
RETURN m AS model,
  coalesce(head([c IN node_counts WHERE c.name = m.name AND c.version = m.version | c.total]), 0) AS nodes,
  coalesce(head([c IN property_counts WHERE c.name = m.name AND c.version = m.version | c.total]), 0) AS properties,
  coalesce(head([c IN relationship_counts WHERE c.name = m.name AND c.version = m.version | c.total]), 0) AS relationships
"""
DEFAULT_INVENTORY = 'MATCH (n0:model) RETURN n0 as model'


@router.get(
    "/",
    summary="Get info on available models",
    dependencies=[Depends(paging_params)],
    responses={
        200: {"description": "Successful Response"},
        404: {"description": "Not found."},
        422: {"description": "Bad parameters (skip or limit?)"},
        503: {"description": "Model statistics unavailable."},
    },
)
def models_get(request: Request, include_counts: bool = False) -> List[ModelWithCounts | ModelInfo]:
    try:
        rows = request.state.mdb.get_with_statement(
            COUNTED_INVENTORY if include_counts else DEFAULT_INVENTORY, {}
        )
        response_model = ModelWithCounts if include_counts else ModelInfo
        models = []
        for row in rows:
            props = dict(row['model'].items())
            if include_counts:
                if any(not isinstance(props.get(key), str) or not props[key].strip()
                       for key in ('name', 'version')):
                    raise ValueError('Missing model name or version')
                props['counts'] = {key: row[key] for key in ('nodes', 'properties', 'relationships')}
            models.append(response_model(**props))
        sorted_models = sorted(models, key=cmp_to_key(model_version_compare))
    except Exception as exc:
        if not include_counts or (isinstance(exc, HTTPException) and exc.status_code == 404):
            raise
        raise HTTPException(status_code=503, detail="Model statistics unavailable.") from exc

    skip = request.state.skip or 0
    limit = request.state.limit
    limit = limit if limit and limit > 0 else None

    result = (sorted_models[skip:skip + limit]
              if limit is not None else sorted_models[skip:])
    # skip and limit are handled upstream; here we return 404 when the result set is empty.
    if not result:
        raise HTTPException(status_code=404, detail="Not found.")
    
    return result


@router.get(
    "/count",
    summary="Get number of available models",
    responses={
        200: {"description": "Successful Response"},
    },
)
def models_count_get(request: Request) -> int:
    stmt = 'MATCH (n0:model) RETURN count(n0) as count'
    ret = request.state.mdb.get_with_statement(
        stmt,
        {}
    )
    return ret[0]['count']
