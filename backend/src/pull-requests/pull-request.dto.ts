import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PullRequestDto {
  @ApiProperty({ description: 'Internal row id', type: 'integer' })
  id: number;

  @ApiProperty({ description: 'Repository in owner/name form' })
  repo: string;

  @ApiProperty({ description: 'PR number', type: 'integer' })
  number: number;

  @ApiProperty({ description: 'PR title', nullable: true })
  title: string | null;

  @ApiProperty({ description: 'PR URL', nullable: true })
  url: string | null;

  @ApiProperty({ description: 'Author GitHub login', nullable: true })
  authorLogin: string | null;

  @ApiProperty({ description: 'Author display name', nullable: true })
  authorName: string | null;

  @ApiProperty({ description: 'PR state (OPEN, CLOSED, MERGED)', nullable: true })
  state: string | null;

  @ApiPropertyOptional({ description: 'Label names on the PR', type: [String] })
  labels: unknown | null;

  @ApiProperty({ description: 'Base (target) branch name', nullable: true })
  baseRefName: string | null;

  @ApiProperty({ description: 'Head (source) branch name', nullable: true })
  headRefName: string | null;

  @ApiProperty({ description: 'Lines added', type: 'integer', nullable: true })
  additions: number | null;

  @ApiProperty({ description: 'Lines deleted', type: 'integer', nullable: true })
  deletions: number | null;

  @ApiProperty({ description: 'Number of files changed', type: 'integer', nullable: true })
  changedFiles: number | null;

  @ApiProperty({ description: 'Size bucket: light (<=100 lines), heavy (101-500), super heavy (>500)', nullable: true })
  sizeLabel: string | null;

  @ApiProperty({ description: 'When the PR was opened (GitHub createdAt)', nullable: true })
  openedAt: Date | null;

  @ApiProperty({ description: 'When the most recent review was submitted on the PR (max reviews[].submittedAt)', nullable: true })
  lastReviewAt: Date | null;

  @ApiProperty({ description: 'When the PR was last updated on GitHub', nullable: true })
  githubUpdatedAt: Date | null;

  @ApiPropertyOptional({ description: 'Raw gh pr list payload', type: 'object' })
  rawPayload: unknown;

  @ApiProperty({ description: 'When the row was created' })
  createdAt: Date;

  @ApiProperty({ description: 'When the row was last updated' })
  updatedAt: Date;
}

export class PullRequestPerRepoDto {
  @ApiProperty({ description: 'Repository in owner/name form' })
  repo: string;

  @ApiProperty({ description: 'Number of PRs pulled for this repo', type: 'integer' })
  count: number;
}

export class PullRequestsPullResponseDto {
  @ApiProperty({ description: 'Repositories queried', type: [String] })
  repos: string[];

  @ApiProperty({ description: 'Label filter applied' })
  label: string;

  @ApiProperty({ description: 'Total number of PRs pulled across all repos', type: 'integer' })
  total: number;

  @ApiProperty({ description: 'Per-repo counts', type: [PullRequestPerRepoDto] })
  perRepo: PullRequestPerRepoDto[];

  @ApiProperty({ description: 'Upserted pull requests', type: [PullRequestDto] })
  pullRequests: PullRequestDto[];
}
