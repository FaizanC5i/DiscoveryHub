/** Evidence as the overview lists it: where it came from, without the text. */
export interface EvidenceSummary {
  chunk_id: number;
  source_title: string;
  page_number: number | null;
}

/** Evidence attached to a proposal: includes the chunk text the review modal shows. */
export interface EvidenceItem extends EvidenceSummary {
  chunk_text: string;
  reason?: string;
}

export interface ProposalView {
  id: number;
  proposed_answer: string;
  agent_status: string;
  is_completed: boolean;
  completion_score: number | null;
  base_version_number: number;
  created_at: string | null;
  missing_information: string[];
  clarification_questions: string[];
  evidence: EvidenceItem[];
}

export interface CurrentAnswer {
  text: string;
  status: string;
  is_completed: boolean;
  completion_score: number | null;
  approved_at: string | null;
}

export interface CheckpointCard {
  checkpoint: {
    id: number;
    code: string;
    name: string;
    question: string;
    /** The design-thinking phase this checkpoint is answered in (e.g. "EMPATHIZE"), or null. */
    phase_code: string | null;
  };
  current_answer: CurrentAnswer | null;
  owner_input: string | null;
  chunk_count: number;
  evidence: EvidenceSummary[];
  pending_proposal: ProposalView | null;
  /** Artifacts that help answer this checkpoint, by name (e.g. "Solution Architecture Document"). */
  suggested_artifacts: string[];
  /** The same artifacts with their description, the project's status and the workspace slug, for the side panel. */
  suggested_artifact_details: SuggestedArtifactDetail[];
}

export interface SuggestedArtifactDetail {
  name: string;
  description: string;
  /** The document's URL part, or null when the artifact has no workspace. */
  slug: string | null;
  /** The document status code (e.g. "GENERATED"), or null when there is no workspace. */
  status: string | null;
  status_label: string;
}

export interface UserDiscoveryOverview {
  running: boolean;
  pending_mapping_chunks: number;
  failed_mapping_chunks: number;
  checkpoints: CheckpointCard[];
}

/** One chunk the agent mapped to a checkpoint, with its text and which answers use it. */
export interface EvidenceChunk {
  chunk_id: number;
  source_id: number;
  source_title: string;
  page_number: number | null;
  chunk_text: string;
  reasons: string[];
  cited_by: ("proposal" | "approved")[];
}

export interface CheckpointEvidence {
  checkpoint_id: number;
  total_chunks: number;
  total_sources: number;
  items: EvidenceChunk[];
}

export interface ApprovalResult {
  proposal_id: number;
  checkpoint_answer_id: number;
  version_number: number;
}