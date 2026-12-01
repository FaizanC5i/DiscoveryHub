"""Indexes for retrieval speed: three new, four redundant ones removed.

Revision ID: 023_performance_indexes
Revises: 022_user_checkpoints

New:
- context_checkpoint_mappings(agent_run_id): the mapping dispatcher reads "the active mappings this run
  created" with a filter on agent_run_id (pillar_dispatch_service), and deleting an agent run has to find
  its mappings through this foreign key. Nothing led with this column.
- context_chunks(mapping_status) INCLUDE (context_content_id): chunk counts by status (pending / failed per
  project) and the "still mapping" check. The existing (context_content_id, mapping_status) index cannot be
  searched by status alone; this is also the index the database's missing-index report asked for.
- checkpoint_answer_proposals(current_answer_id, status): "the pending proposal of an answer". Not filtered
  on purpose: the application passes the status as a bound parameter, which a filtered index cannot serve.

Removed (each is only a leading prefix of another index with the same filter, so it cannot serve a query
the other index does not already serve):
- ix_context_chunks_context_content_id, prefix of uq_context_chunks_content_number and
  ix_context_chunks_content_mapping_status.
- ix_proposal_evidence_proposal_id, prefix of uq_proposal_evidence_proposal_mapping.
- ix_checkpoint_answer_evidence_answer_version_id, prefix of uq_checkpoint_answer_evidence_version_chunk.
- ix_checkpoint_answer_proposals_current_answer_id, prefix of the new composite index above.

Indexes only: no data and no columns change. Downgrade recreates the removed indexes and drops the new ones.
"""

from collections.abc import Sequence

from alembic import op

revision: str = "023_performance_indexes"
down_revision: str | None = "022_user_checkpoints"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_index(
        "ix_context_checkpoint_mappings_agent_run_id", "context_checkpoint_mappings", ["agent_run_id"]
    )
    op.create_index(
        "ix_context_chunks_mapping_status",
        "context_chunks",
        ["mapping_status"],
        mssql_include=["context_content_id"],
    )
    op.create_index(
        "ix_checkpoint_answer_proposals_answer_status",
        "checkpoint_answer_proposals",
        ["current_answer_id", "status"],
    )

    # The composite index above now serves every look-up the first three used to serve.
    op.drop_index("ix_checkpoint_answer_proposals_current_answer_id", table_name="checkpoint_answer_proposals")
    op.drop_index("ix_context_chunks_context_content_id", table_name="context_chunks")
    op.drop_index("ix_proposal_evidence_proposal_id", table_name="proposal_evidence")
    op.drop_index("ix_checkpoint_answer_evidence_answer_version_id", table_name="checkpoint_answer_evidence")


def downgrade() -> None:
    op.create_index(
        "ix_checkpoint_answer_evidence_answer_version_id", "checkpoint_answer_evidence", ["answer_version_id"]
    )
    op.create_index("ix_proposal_evidence_proposal_id", "proposal_evidence", ["proposal_id"])
    op.create_index("ix_context_chunks_context_content_id", "context_chunks", ["context_content_id"])
    op.create_index(
        "ix_checkpoint_answer_proposals_current_answer_id", "checkpoint_answer_proposals", ["current_answer_id"]
    )

    op.drop_index("ix_checkpoint_answer_proposals_answer_status", table_name="checkpoint_answer_proposals")
    op.drop_index("ix_context_chunks_mapping_status", table_name="context_chunks")
    op.drop_index("ix_context_checkpoint_mappings_agent_run_id", table_name="context_checkpoint_mappings")
