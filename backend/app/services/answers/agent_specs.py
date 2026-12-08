"""
What makes the User Discovery agent and the Tech Discovery agent different, in one place.

Analogy: a job description template. Two specialists (User, Tech) do the same kind of work
in the same way; only their name tag, which pile of cases they read, and which filing cabinet
they write to differ. Everything else in user_context.py, user_agent.py, answer_pipeline.py
and answer_review.py reads that difference from one AgentSpec instead of hardcoding it twice.
"""

from dataclasses import dataclass


@dataclass(frozen=True)
class AgentSpec:
    label: str
    """Human-readable name for log lines and error messages, e.g. "User Discovery"."""

    pillar_code: str
    """discovery_pillars.code this agent reads evidence for and writes answers to."""

    db_agent_code: str
    """agents.agent_code: which row in the agents table owns this agent's runs."""

    prompt_agent_code: str
    """Sent as payload["agent"]["agent_code"] in the request to Agent5i."""

    prompt_pillar_code: str
    """Sent as payload["agent"]["pillar_code"] in the request to Agent5i."""

    request_prefix: str
    """Text prefix placed before the JSON batch, so the platform routes the request correctly."""

    agent_name_setting: str
    """Name of the Settings attribute holding the Agent5i "name" field for this agent."""

    timeout_setting: str
    """Name of the Settings attribute holding this agent's call timeout, in seconds."""

    lock_key: str
    """Key used for this agent's per-project run lock. Lets User and Tech runs proceed independently."""


USER_SPEC = AgentSpec(
    label="User Discovery",
    pillar_code="USER",
    db_agent_code="USER_AGENT",
    prompt_agent_code="USER_DISCOVERY_AGENT",
    prompt_pillar_code="USER_DISCOVERY",
    request_prefix="USER DISCOVERY REQUEST\n",
    agent_name_setting="agent5i_user_agent_name",
    timeout_setting="user_agent_timeout_seconds",
    lock_key="USER",
)

TECH_SPEC = AgentSpec(
    label="Tech Discovery",
    pillar_code="TECH",
    db_agent_code="TECH_AGENT",
    prompt_agent_code="TECH_DISCOVERY_AGENT",
    prompt_pillar_code="TECH_DISCOVERY",
    request_prefix="TECH DISCOVERY REQUEST\n",
    agent_name_setting="agent5i_tech_agent_name",
    timeout_setting="tech_agent_timeout_seconds",
    lock_key="TECH",
)

DATA_SPEC = AgentSpec(
    label="Data Discovery",
    pillar_code="DATA",
    db_agent_code="DATA_AGENT",
    prompt_agent_code="DATA_DISCOVERY_AGENT",
    prompt_pillar_code="DATA_DISCOVERY",
    request_prefix="DATA DISCOVERY REQUEST\n",
    agent_name_setting="agent5i_data_agent_name",
    timeout_setting="data_agent_timeout_seconds",
    lock_key="DATA",
)
