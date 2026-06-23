import { BadRequestException, Controller, Get, Param } from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ThreadsService } from './threads.service';
import { ThreadMessage, ThreadPullResponse } from './thread.types';
import { ThreadMessageDto, ThreadPullResponseDto } from './thread.dto';

@ApiTags('threads')
@Controller('threads')
export class ThreadsController {
  constructor(private readonly threads: ThreadsService) {}

  @ApiOperation({
    summary: 'Return persisted messages for a thread',
    description: 'Returns all messages saved for a given internal thread id, oldest first.',
  })
  @ApiParam({
    name: 'threadId',
    description: 'Internal thread id from the threads table',
    type: 'integer',
  })
  @ApiResponse({ status: 200, type: [ThreadMessageDto] })
  @Get(':threadId/messages')
  async getMessagesByThreadId(
    @Param('threadId') threadId: string,
  ): Promise<ThreadMessage[]> {
    const id = parseInt(threadId, 10);
    if (Number.isNaN(id)) {
      throw new BadRequestException('threadId must be a number');
    }
    return this.threads.getMessagesByThreadId(id);
  }

  @ApiOperation({
    summary: 'Pull a thread from Slack and persist it',
    description:
      'Fetches a thread via slackcli conversations read and saves the parent message ' +
      'plus every reply to the database. Existing messages are upserted by channel + timestamp.',
  })
  @ApiParam({
    name: 'channelId',
    description: 'Slack channel id (e.g. C1234567890)',
  })
  @ApiParam({
    name: 'threadTs',
    description: 'Thread timestamp (the parent message ts)',
  })
  @ApiResponse({ status: 200, type: ThreadPullResponseDto })
  @Get(':channelId/:threadTs')
  pullThread(
    @Param('channelId') channelId: string,
    @Param('threadTs') threadTs: string,
  ): Promise<ThreadPullResponse> {
    return this.threads.pullThread(channelId, threadTs);
  }
}
