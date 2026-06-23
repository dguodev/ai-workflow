/** Raw author object from `gh pr list --json author`. */
export interface RawPrAuthor {
  login?: string;
  name?: string;
}

/** Raw label object from `gh pr list --json labels`. */
export interface RawPrLabel {
  id?: string;
  name?: string;
  description?: string;
  color?: string;
}

/** Raw review object from `gh pr list --json reviews`. */
export interface RawPrReview {
  submittedAt?: string;
  state?: string;
  author?: RawPrAuthor;
}

/** Raw PR object returned by `gh pr list --json ...`. */
export interface RawPullRequest {
  number: number;
  title?: string;
  url?: string;
  state?: string;
  isDraft?: boolean;
  author?: RawPrAuthor;
  labels?: RawPrLabel[];
  reviews?: RawPrReview[];
  baseRefName?: string;
  headRefName?: string;
  additions?: number;
  deletions?: number;
  changedFiles?: number;
  createdAt?: string;
  updatedAt?: string;
}

/** Persisted pull request row (matches the `pull_requests` table). */
export interface PullRequest {
  id: number;
  repo: string;
  number: number;
  title: string | null;
  url: string | null;
  authorLogin: string | null;
  authorName: string | null;
  state: string | null;
  labels: unknown | null;
  baseRefName: string | null;
  headRefName: string | null;
  additions: number | null;
  deletions: number | null;
  changedFiles: number | null;
  sizeLabel: string | null;
  openedAt: Date | null;
  lastReviewAt: Date | null;
  githubUpdatedAt: Date | null;
  rawPayload: unknown;
  createdAt: Date;
  updatedAt: Date;
}

/** Size bucket assigned to a PR based on total line changes. */
export type PrSizeLabel = 'light' | 'heavy' | 'super heavy';

/** Response returned by the pull endpoint. */
export interface PullRequestsPullResponse {
  repos: string[];
  label: string;
  total: number;
  perRepo: Array<{ repo: string; count: number }>;
  pullRequests: PullRequest[];
}
