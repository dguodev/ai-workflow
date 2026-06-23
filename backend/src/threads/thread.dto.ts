import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ThreadMessageDto {
  @ApiProperty({ description: 'Internal message id', type: 'integer' })
  id: number;

  @ApiProperty({ description: 'Internal thread id this message belongs to', type: 'integer', nullable: true })
  threadId: number | null;

  @ApiProperty({ description: 'Slack channel id' })
  channelId: string;

  @ApiProperty({ description: 'Message timestamp' })
  ts: string;

  @ApiProperty({ description: 'Thread timestamp if this message is part of a thread', nullable: true })
  threadTs: string | null;

  @ApiProperty({ description: 'Slack user id of the message author', nullable: true })
  userId: string | null;

  @ApiProperty({ description: 'Display name of the message author (resolved from slack_users cache)', nullable: true })
  userName: string | null;

  @ApiProperty({ description: 'Message text', nullable: true })
  text: string | null;

  @ApiProperty({ description: 'Slack message type', nullable: true })
  type: string | null;

  @ApiProperty({ description: 'Number of replies if this is a parent message', type: 'integer', nullable: true })
  replyCount: number | null;

  @ApiPropertyOptional({ description: 'Message reactions', type: 'object' })
  reactions: unknown | null;

  @ApiPropertyOptional({ description: 'Attached files metadata', type: 'object' })
  files: unknown | null;

  @ApiProperty({ description: 'Raw Slack message payload', type: 'object' })
  rawPayload: unknown;

  @ApiProperty({ description: 'When the row was created' })
  createdAt: Date;

  @ApiProperty({ description: 'When the row was last updated' })
  updatedAt: Date;
}

export class ThreadPullResponseDto {
  @ApiProperty({ description: 'Slack channel id' })
  channelId: string;

  @ApiProperty({ description: 'Thread timestamp (parent message ts)' })
  threadTs: string;

  @ApiProperty({ description: 'Number of messages in the thread', type: 'integer' })
  messageCount: number;

  @ApiProperty({ description: 'Messages in the thread', type: [ThreadMessageDto] })
  messages: ThreadMessageDto[];
}
