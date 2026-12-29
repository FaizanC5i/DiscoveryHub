/**
 * Backend API paths, in one place. Services import these instead of writing
 * "/api/auth/..." strings, so a backend path change touches one file.
 */
export const API_PATHS = {
  auth: {
    signUp: "/api/auth/signup",
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    refresh: "/api/auth/refresh",
    me: "/api/auth/me",
    forgotPassword: "/api/auth/forgot-password",
    resetPassword: "/api/auth/reset-password",
  },
  projects: {
    list: "/api/projects",
    detail: (projectId: number | string) => `/api/projects/${projectId}`,
  },
    sources: {
    list: (projectId: number | string) => `/api/projects/${projectId}/sources`,
    detail: (projectId: number | string, sourceId: number | string) =>
      `/api/projects/${projectId}/sources/${sourceId}`,
    reprocess: (projectId: number | string, sourceId: number | string) =>
      `/api/projects/${projectId}/sources/${sourceId}/reprocess`,
    file: (projectId: number | string, sourceId: number | string) =>
      `/api/projects/${projectId}/sources/${sourceId}/file`,
    text: (projectId: number | string, sourceId: number | string) =>
      `/api/projects/${projectId}/sources/${sourceId}/text`,
  },
  notes: {
    list: (projectId: number | string) => `/api/projects/${projectId}/notes`,
    detail: (projectId: number | string, noteId: number | string) =>
      `/api/projects/${projectId}/notes/${noteId}`,
  },
    userDiscovery: {
    overview: (projectId: number | string) => `/api/projects/${projectId}/user-discovery`,
    runs: (projectId: number | string) => `/api/projects/${projectId}/user-discovery/runs`,
    regenerate: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/user-discovery/checkpoints/${checkpointId}/regenerate`,
    input: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/user-discovery/checkpoints/${checkpointId}/input`,
    approve: (projectId: number | string, proposalId: number | string) =>
      `/api/projects/${projectId}/user-discovery/proposals/${proposalId}/approve`,
    approveAll: (projectId: number | string) => `/api/projects/${projectId}/user-discovery/proposals/approve-all`,
    evidence: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/user-discovery/checkpoints/${checkpointId}/evidence`,
  },
  techDiscovery: {
    overview: (projectId: number | string) => `/api/projects/${projectId}/tech-discovery`,
    runs: (projectId: number | string) => `/api/projects/${projectId}/tech-discovery/runs`,
    regenerate: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/tech-discovery/checkpoints/${checkpointId}/regenerate`,
    input: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/tech-discovery/checkpoints/${checkpointId}/input`,
    approve: (projectId: number | string, proposalId: number | string) =>
      `/api/projects/${projectId}/tech-discovery/proposals/${proposalId}/approve`,
    approveAll: (projectId: number | string) => `/api/projects/${projectId}/tech-discovery/proposals/approve-all`,
    evidence: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/tech-discovery/checkpoints/${checkpointId}/evidence`,
  },
  dataDiscovery: {
    overview: (projectId: number | string) => `/api/projects/${projectId}/data-discovery`,
    runs: (projectId: number | string) => `/api/projects/${projectId}/data-discovery/runs`,
    regenerate: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/data-discovery/checkpoints/${checkpointId}/regenerate`,
    input: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/data-discovery/checkpoints/${checkpointId}/input`,
    approve: (projectId: number | string, proposalId: number | string) =>
      `/api/projects/${projectId}/data-discovery/proposals/${proposalId}/approve`,
    approveAll: (projectId: number | string) => `/api/projects/${projectId}/data-discovery/proposals/approve-all`,
    evidence: (projectId: number | string, checkpointId: number | string) =>
      `/api/projects/${projectId}/data-discovery/checkpoints/${checkpointId}/evidence`,
  },
  mom: {
    transcripts: "/api/mom/transcripts",
    minutes: "/api/mom/minutes",
    detailedSummary: "/api/mom/detailed-summary",
    download: "/api/mom/download",
    attach: "/api/mom/attach",
  },
} as const;
