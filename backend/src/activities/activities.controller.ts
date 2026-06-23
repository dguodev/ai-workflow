import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ActivitiesService } from './activities.service';
import {
  ActivitiesResponse,
  ActivityViewsResponse,
} from './activity.types';
import {
  ActivitiesResponseDto,
  ActivityViewsResponseDto,
} from './activity.dto';

@ApiTags('activities')
@Controller('activities')
export class ActivitiesController {
  constructor(private readonly activities: ActivitiesService) {}

  @ApiOperation({
    summary: 'Pull the Slack Activity feed',
    description:
      'Returns the Slack Activity feed (mentions, threads, DMs, reactions, invites). ' +
      'Referenced messages and threads are persisted to the database, and each activity ' +
      'is enriched with the saved message text.',
  })
  @ApiQuery({
    name: 'mode',
    required: false,
    description: 'Feed mode: chrono_reads_and_unreads (default) or priority_unreads_v1',
  })
  @ApiQuery({
    name: 'types',
    required: false,
    description: 'Comma-separated activity entry types to include',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items to return (default 50)',
    type: 'integer',
  })
  @ApiQuery({
    name: 'cursor',
    required: false,
    description: 'Pagination cursor from a previous response (nextCursor)',
  })
  @ApiResponse({ status: 200, type: ActivitiesResponseDto })
  @Get()
  getActivities(
    @Query('mode') mode?: string,
    @Query('types') types?: string,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
  ): Promise<ActivitiesResponse> {
    return this.activities.getActivities({
      mode,
      types,
      limit: limit ? parseInt(limit, 10) : undefined,
      cursor,
    });
  }

  @ApiOperation({
    summary: 'List Activity tabs/views',
    description: 'Lists the Activity tabs (All, DMs, Mentions, Threads, custom) with their filters.',
  })
  @ApiResponse({ status: 200, type: ActivityViewsResponseDto })
  @Get('views')
  getViews(): Promise<ActivityViewsResponse> {
    return this.activities.getViews();
  }
}
