from typing import Annotated

from fastapi import APIRouter, Depends

from ..dependencies import get_mdb
from ..mdb import MDBReader

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get(
    "/cache/clear",
    summary="Invalidate query caches across workers in this container.",
    responses={
        200: {"description": "Cache cleared successfully."},
    },
)
def cache_clear(mdb_reader: Annotated[MDBReader, Depends(get_mdb)]):
    """Invalidate every worker cache before its next cache access.

    Call this after a daily MDB data update to ensure subsequent requests
    reflect the latest data rather than serving stale cached results.
    """
    mdb_reader.clear_cache()
    return {"status": "cache cleared"}
