import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { asc, eq } from 'drizzle-orm';
import { Database, DRIZZLE } from '../db/db.provider';
import { pullRequests } from '../db/schema';
import { GitHubCliService } from '../github/githubcli.service';
import {
  PullRequest,
  PullRequestsPullResponse,
  RawPullRequest,
  RawPrReview,
  PrSizeLabel,
} from './pull-request.types';

const DEFAULT_REPOS = [
  'lotusflare/lfkeycloak',
  'lotusflare/ts-polaris',
  'lotusflare/lua',
];
const DEFAULT_LABEL = 'petal';
const PR_FETCH_LIMIT = 1000;

const PR_FIELDS = [
  'number',
  'title',
  'url',
  'state',
  'isDraft',
  'author',
  'labels',
  'reviews',
  'baseRefName',
  'headRefName',
  'additions',
  'deletions',
  'changedFiles',
  'createdAt',
  'updatedAt',
].join(',');

@Injectable()
export class PullRequestsService {
  private readonly logger = new Logger(PullRequestsService.name);
  private readonly repos: string[];
  private readonly label: string;

  constructor(
    private readonly gh: GitHubCliService,
    @Inject(DRIZZLE) private readonly db: Database,
    config: ConfigService,
  ) {
    const reposEnv = config.get<string>('GITHUB_PR_REPOS');
    this.repos = reposEnv
      ? reposEnv
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean)
      : DEFAULT_REPOS;
    this.label = config.get<string>('GITHUB_PR_LABEL') ?? DEFAULT_LABEL;
  }

  /**
   * Pull all open PRs tagged with the configured label from each configured
   * repo via `gh pr list`, then upsert them into the `pull_requests` table.
   * `openedAt` captures when each PR was opened (GitHub `createdAt`).
   */
  async pullPullRequests(): Promise<PullRequestsPullResponse> {
    const perRepo: Array<{ repo: string; count: number }> = [];
    const collected: Array<{ repo: string; raw: RawPullRequest }> = [];

    for (const repo of this.repos) {
      try {
        const rows = await this.gh.runJson<RawPullRequest[]>([
          'pr',
          'list',
          '--repo',
          repo,
          '--state',
          'open',
          '--label',
          this.label,
          '--limit',
          String(PR_FETCH_LIMIT),
          '--json',
          PR_FIELDS,
        ]);
        for (const raw of rows) {
          collected.push({ repo, raw });
        }
        perRepo.push({ repo, count: rows.length });
      } catch (err) {
        this.logger.error(
          `Failed to list PRs for ${repo}: ${(err as Error).message}`,
        );
        perRepo.push({ repo, count: 0 });
      }
    }

    const saved: PullRequest[] = [];
    for (const { repo, raw } of collected) {
      const lastReviewAt = this.latestReviewAt(raw.reviews);
      const additions = raw.additions ?? null;
      const deletions = raw.deletions ?? null;
      const changedFiles = raw.changedFiles ?? null;
      const sizeLabel = this.classifySize(additions, deletions);
      const [row] = await this.db
        .insert(pullRequests)
        .values({
          repo,
          number: raw.number,
          title: raw.title ?? null,
          url: raw.url ?? null,
          authorLogin: raw.author?.login ?? null,
          authorName: raw.author?.name || null,
          state: raw.state ?? null,
          labels: (raw.labels ?? []).map((l) => l.name).filter(Boolean),
          baseRefName: raw.baseRefName ?? null,
          headRefName: raw.headRefName ?? null,
          additions,
          deletions,
          changedFiles,
          sizeLabel,
          openedAt: raw.createdAt ? new Date(raw.createdAt) : null,
          lastReviewAt,
          githubUpdatedAt: raw.updatedAt ? new Date(raw.updatedAt) : null,
          rawPayload: raw,
        })
        .onConflictDoUpdate({
          target: [pullRequests.repo, pullRequests.number],
          set: {
            title: raw.title ?? null,
            url: raw.url ?? null,
            authorLogin: raw.author?.login ?? null,
            authorName: raw.author?.name || null,
            state: raw.state ?? null,
            labels: (raw.labels ?? []).map((l) => l.name).filter(Boolean),
            baseRefName: raw.baseRefName ?? null,
            headRefName: raw.headRefName ?? null,
            additions,
            deletions,
            changedFiles,
            sizeLabel,
            openedAt: raw.createdAt ? new Date(raw.createdAt) : null,
            lastReviewAt,
            githubUpdatedAt: raw.updatedAt ? new Date(raw.updatedAt) : null,
            rawPayload: raw,
            updatedAt: new Date(),
          },
        })
        .returning();
      if (row) saved.push(row);
    }

    saved.sort((a, b) => a.openedAt!.getTime() - b.openedAt!.getTime());

    return {
      repos: this.repos,
      label: this.label,
      total: saved.length,
      perRepo,
      pullRequests: saved,
    };
  }

  /** Return all persisted pull requests, oldest opened first. */
  async listPullRequests(): Promise<PullRequest[]> {
    return this.db.query.pullRequests.findMany({
      orderBy: asc(pullRequests.openedAt),
    });
  }

  /** Return persisted pull requests for a single repo, oldest opened first. */
  async listByRepo(repo: string): Promise<PullRequest[]> {
    return this.db.query.pullRequests.findMany({
      where: eq(pullRequests.repo, repo),
      orderBy: asc(pullRequests.openedAt),
    });
  }

  /**
   * Compute the timestamp of the most recent review on a PR. Returns null
   * when the PR has no reviews. `submittedAt` is an ISO 8601 string from
   * `gh pr list --json reviews`.
   */
  private latestReviewAt(reviews?: RawPrReview[]): Date | null {
    if (!reviews || reviews.length === 0) return null;
    let max: Date | null = null;
    for (const r of reviews) {
      if (!r.submittedAt) continue;
      const d = new Date(r.submittedAt);
      if (Number.isNaN(d.getTime())) continue;
      if (max === null || d > max) max = d;
    }
    return max;
  }

  /**
   * Classify a PR by total line changes (additions + deletions):
   *   light       -> <= 100 lines
   *   heavy       -> 101-500 lines
   *   super heavy -> > 500 lines
   * Returns null when additions/deletions are unknown.
   */
  private classifySize(
    additions: number | null,
    deletions: number | null,
  ): PrSizeLabel | null {
    if (additions === null && deletions === null) return null;
    const total = (additions ?? 0) + (deletions ?? 0);
    if (total <= 100) return 'light';
    if (total <= 500) return 'heavy';
    return 'super heavy';
  }
}
