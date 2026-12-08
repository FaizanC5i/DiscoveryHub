"""Finds discovery checkpoints by code.

The ids are not fixed: the database holds the User Discovery checkpoints USR-01..USR-19
(migration 022), the Tech Discovery checkpoints TEC-01..TEC-18 (migration 024) and the Data
Discovery checkpoints DAT-01..DAT-18 (migration 026), not the older USER/DATA/TECH seed.
Tests must look a checkpoint up by code.
"""

from functools import lru_cache

from sqlalchemy import select

from app.db.models import DiscoveryCheckpoint
from app.db.session import get_session_factory

FIRST_USER_CHECKPOINT = "USR-01"  # Problem Statement
FIRST_TECH_CHECKPOINT = "TEC-01"  # Solution Architecture Assessment
FIRST_DATA_CHECKPOINT = "DAT-01"  # Data Source Inventory


@lru_cache
def checkpoint_id_for(code: str) -> int:
    with get_session_factory()() as db:
        found = db.scalar(select(DiscoveryCheckpoint.id).where(DiscoveryCheckpoint.code == code))
    if found is None:
        raise LookupError(f"Checkpoint {code} is not in the database. Run the migrations.")
    return found
