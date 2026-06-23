import { Controller, Get, Param } from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PullRequestsService } from './pull-requests.service';
import {
  PullRequest,
  PullRequestsPullResponse,
} from './pull-request.types';
import {
  PullRequestDto,
  PullRequestsPullResponseDto,
} from './pull-request.dto';

@ApiTags('pull-requests')
@Controller('pull-requests')
export class PullRequestsController {
  constructor(private readonly prs: PullRequestsService) {}

  @ApiOperation({
    summary: 'Pull open PRs tagged "petal" from configured GitHub repos',
    description:
      'Fetches open pull requests labeled with the configured label ' +
      '(default "petal") from the configured repos (default: ' +
      'lotusflare/lfkeycloak, lotusflare/ts-polaris, lotusflare/lua) via ' +
      '`gh pr list` and upserts them into the database. `openedAt` holds ' +
      'when each PR was opened (GitHub createdAt).',
  })
  @ApiResponse({ status: 200, type: PullRequestsPullResponseDto })
  @Get('pull')
  pull(): Promise<PullRequestsPullResponse> {
    return this.prs.pullPullRequests();
  }

  @ApiOperation({
    summary: 'List all persisted pull requests',
    description:
      'Returns all PR rows currently stored in the database, oldest opened first.',
  })
  @ApiResponse({ status: 200, type: [PullRequestDto] })
  @Get()
  list(): Promise<PullRequest[]> {
    return this.prs.listPullRequests();
  }

  @ApiOperation({
    summary: 'List persisted pull requests for a repo',
    description:
      'Returns stored PR rows for a given owner/name repo, oldest opened first.',
  })
  @ApiParam({
    name: 'repo',
    description: 'Repository in owner/name form (e.g. lotusflare/lfkeycloak)',
  })
  @ApiResponse({ status: 200, type: [PullRequestDto] })
  @Get(':repo')
  listByRepo(@Param('repo') repo: string): Promise<PullRequest[]> {
    return this.prs.listByRepo(repo);
  }
}
