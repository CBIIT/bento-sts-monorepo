"""
bento_sts.mdb

Class to instantiate a connection and query an MDB in a Neo4j database.
"""

import os
import logging
import tempfile
from pathlib import Path
from threading import RLock
from uuid import UUID, uuid4
from functools import wraps
from neo4j import GraphDatabase
from dotenv import load_dotenv
from fastapi import HTTPException
from cachetools import TTLCache

# Decorator functions to produce executed transactions based on an
# underlying query/param function:

logger = logging.getLogger(__name__)
# Uvicorn already attaches handlers to uvicorn.error; avoids extra app-level logging setup.
_cache_log = logging.getLogger("uvicorn.error")
load_dotenv()

def read_txn(func):
    """
    Decorates a query function to run a read transaction based on
    its query.
    Query function should return a tuple (qry_string, param_dict).
    Returns list of driver Records.
    If a query returns 0 records, raise an HTTPException (unless raise_on_empty=False)
    """

    @wraps(func)
    def rd(self, *args, **kwargs):
        # Extract raise_on_empty from kwargs, default to True
        raise_on_empty = kwargs.pop('raise_on_empty', True)
        
        def txn_q(tx):
            (qry, parms) = func(self, *args, **kwargs)
            result = tx.run(qry, parameters=parms)
            return [rec for rec in result]
        with self.driver.session() as session:
            result = session.execute_read(txn_q)
            if len(result) == 0 and raise_on_empty:
                raise HTTPException(status_code=404,
                                    detail="Not found.")
            return result
    return rd


class MDBReader(object):
    def __init__(
        self,
        uri: str = os.environ.get("NEO4J_MDB_URI"),
        user: str = os.environ.get("NEO4J_MDB_USER"),
        password: str = os.environ.get("NEO4J_MDB_PASS")
    ):
        self.uri = uri
        self.user = user
        self.password = password
        self._cache = TTLCache(
            maxsize=int(os.environ.get("STS_CACHE_MAXSIZE", 4096)),
            ttl=int(os.environ.get("STS_CACHE_TTL", 28800)),
        )
        marker_path = os.environ.get("STS_CACHE_GENERATION_FILE")
        self._cache_generation_file = (
            Path(marker_path) if marker_path else None
        )
        self._cache_lock = RLock()
        self._cache_generation = None
        try:
            self.driver = GraphDatabase.driver(
                self.uri, auth=(self.user, self.password)
            )
        except Exception as e:
            logger.warning(f"MDB not connected: {e}")

    def close(self):
        self.driver.close()
        
    @read_txn
    def _execute_query(self, qry: str, parms: dict = {}):
        return (qry, parms)

    def get_with_statement(self, qry: str, parms: dict = {}, raise_on_empty: bool = True):
        """Run an arbitrary read statement, returning cached results when available.

        Results are cached using the configured `STS_CACHE_TTL`, which defaults to
        28800 seconds (8 hours). Cache misses execute the query against Neo4j.
        HTTPException(404) responses are never cached.

        Args:
            qry: Cypher query string
            parms: Query parameters
            raise_on_empty: If True (default), raises HTTPException(404) when no results found.
                          If False, returns empty list when no results found.
        """
        key = (qry, tuple(sorted(parms.items())), raise_on_empty)
        with self._cache_lock:
            generation = self._sync_cache_generation()
            if key in self._cache:
                preview = qry.split("\n")[0].strip()[:60]
                parms_str = f" parms={parms}" if parms else ""
                _cache_log.info("mdb cache HIT  [size=%d] query='%s'%s", len(self._cache), preview, parms_str)
                return self._cache[key]

        result = self._execute_query(qry, parms, raise_on_empty=raise_on_empty)
        with self._cache_lock:
            # Do not cache a query that started before invalidation.
            if self._sync_cache_generation() == generation:
                self._cache[key] = result
        return result

    def _get_cache_generation_file(self):
        # Resolve on demand; bypass cache on failure and retry later.
        if self._cache_generation_file is None:
            self._cache_generation_file = Path(tempfile.gettempdir()) / "sts-cache.generation"
        return self._cache_generation_file

    def _sync_cache_generation(self):
        # Called under the local lock; workers share the marker, not the cache.
        try:
            marker = self._get_cache_generation_file()
            try:
                generation = marker.read_text(encoding="ascii")
            except FileNotFoundError:
                # Establish a unique generation before caching, including after
                # temporary-directory cleanup. Publication remains atomic.
                self.clear_cache()
                generation = marker.read_text(encoding="ascii")
            UUID(generation)
        except (OSError, ValueError) as exc:
            if self._cache_generation is None or isinstance(self._cache_generation, str):
                _cache_log.warning("mdb cache marker unavailable; bypassing cache: %s", exc)
            # A distinct token on every failure clears existing entries and
            # prevents an in-flight query from being stored while unsynchronized.
            generation = object()
        if generation != self._cache_generation:
            self._cache.clear()
            self._cache_generation = generation
        return generation

    def clear_cache(self):
        """Invalidate all workers sharing the marker before their next cache use."""
        with self._cache_lock:
            marker = self._get_cache_generation_file()
            stream = tempfile.NamedTemporaryFile(
                mode="w", encoding="ascii", dir=marker.parent, delete=False,
            )
            try:
                with stream:
                    stream.write(uuid4().hex)
                os.replace(stream.name, marker)  # Publish atomically, or fail.
            finally:
                Path(stream.name).unlink(missing_ok=True)
            count = len(self._cache)
            self._cache.clear()
            _cache_log.info("mdb cache cleared (%d local entries evicted)", count)
