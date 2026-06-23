import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ActivityDto {
  @ApiProperty({ description: 'Unique key for this activity entry' })
  key: string;

  @ApiProperty({ description: 'Activity entry type, e.g. at_user, thread_v2, dm' })
  type: string;

  @ApiProperty({ description: 'Whether the activity is unread' })
  isUnread: boolean;

  @ApiProperty({ description: 'Slack feed timestamp for this activity' })
  feedTs: string;

  @ApiPropertyOptional({ description: 'Channel ID where the activity happened' })
  channelId?: string;

  @ApiPropertyOptional({ description: 'Thread timestamp (parent message ts) if this is a thread' })
  threadTs?: string;

  @ApiPropertyOptional({ description: 'Message timestamp for this activity' })
  messageTs?: string;

  @ApiPropertyOptional({ description: 'Slack user ID of the message author' })
  authorUserId?: string;

  @ApiPropertyOptional({ description: 'Display name of the message author (resolved from slack_users cache)', nullable: true })
  authorUserName?: string | null;

  @ApiPropertyOptional({ description: 'Message text loaded from the database', nullable: true })
  text?: string | null;

  @ApiPropertyOptional({ description: 'Reaction name if this is a reaction activity' })
  reaction?: string;

  @ApiPropertyOptional({ description: 'Number of unread messages in the thread', type: 'integer' })
  unreadCount?: number;
}

export class ActivitiesResponseDto {
  @ApiProperty({ description: 'Total number of activities returned', type: 'integer' })
  total: number;

  @ApiProperty({ description: 'Number of unread activities', type: 'integer' })
  unread: number;

  @ApiProperty({ description: 'Cursor for the next page' })
  nextCursor: string;

  @ApiProperty({ description: 'Activity entries', type: [ActivityDto] })
  activities: ActivityDto[];
}

export class ActivityViewDto {
  @ApiProperty({ description: 'View ID' })
  id: string;

  @ApiProperty({ description: 'Human-readable view name' })
  name: string;

  @ApiProperty({ description: 'View type' })
  view_type: string;

  @ApiPropertyOptional({ description: 'Position of the view' })
  position?: string;

  @ApiPropertyOptional({ description: 'Sort order' })
  sort?: string;

  @ApiPropertyOptional({ description: 'Display density' })
  density?: string;

  @ApiPropertyOptional({ description: 'View emoji', nullable: true })
  emoji?: string | null;

  @ApiPropertyOptional({ description: 'View filters', type: 'object' })
  filters?: {
    entry_types?: string[];
    priority_only?: boolean;
  };
}

export class ActivityViewsResponseDto {
  @ApiProperty({ description: 'Total number of views', type: 'integer' })
  total: number;

  @ApiProperty({ description: 'Activity views/tabs', type: [ActivityViewDto] })
  views: ActivityViewDto[];
}
