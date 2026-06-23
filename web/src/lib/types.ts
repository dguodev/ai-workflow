export type SizeLabel = "light" | "heavy" | "super heavy";

export interface PullRequest {
  id: number;
  repo: string;
  number: number;
  title: string | null;
  url: string | null;
  authorLogin: string | null;
  authorName: string | null;
  state: string | null;
  labels: string[] | null;
  baseRefName: string | null;
  headRefName: string | null;
  additions: number | null;
  deletions: number | null;
  changedFiles: number | null;
  sizeLabel: SizeLabel | null;
  openedAt: string | null;
  lastReviewAt: string | null;
  githubUpdatedAt: string | null;
  rawPayload: unknown;
  createdAt: string;
  updatedAt: string;
}

export interface PullRequestPerRepo {
  repo: string;
  count: number;
}

export interface PullRequestsPullResponse {
  repos: string[];
  label: string;
  total: number;
  perRepo: PullRequestPerRepo[];
  pullRequests: PullRequest[];
}
