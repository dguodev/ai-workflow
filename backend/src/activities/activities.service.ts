import { Injectable, Logger } from '@nestjs/common';
import { ChannelsService } from '../channels/channels.service';
import { SlackCliService } from '../slack/slackcli.service';
import { ThreadsService } from '../threads/threads.service';
import { UsersService } from '../users/users.service';
import {
  Activity,
  ActivitiesResponse,
  ActivityViewsResponse,
  RawActivityFeed,
  RawActivityItem,
  RawActivityViews,
} from './activity.types';

export interface GetActivitiesOptions {
  mode?: string;
  types?: string;
  limit?: number;
  cursor?: string;
}

@Injectable()
export class ActivitiesService {
  private readonly logger = new Logger(ActivitiesService.name);

  constructor(
    private readonly slack: SlackCliService,
    private readonly threads: ThreadsService,
    private readonly users: UsersService,
    private readonly channels: ChannelsService,
  ) {}

  /**
   * Pull activities from Slack's Activity feed (mentions, threads, DMs,
   * reactions, invites) via `slackcli activity feed`, then persist the
   * actual message text for every referenced thread and message.
   */
  async getActivities(
    opts: GetActivitiesOptions = {},
  ): Promise<ActivitiesResponse> {
    const args = ['activity', 'feed'];
    if (opts.mode) args.push('--mode', opts.mode);
    if (opts.types) args.push('--types', opts.types);
    if (opts.limit) args.push('--limit', String(opts.limit));
    if (opts.cursor) args.push('--cursor', opts.cursor);

    const data = await this.slack.runJson<RawActivityFeed>(args);
    const rawItems = data.items ?? [];
    const activities = rawItems.map((i) => this.toActivity(i));

    await this.persistActivities(activities);
    await this.enrichWithText(activities);
    await this.enrichWithAuthorNames(activities);
    await this.enrichWithChannelNames(activities);

    return {
      total: activities.length,
      unread: activities.filter((a) => a.isUnread).length,
      nextCursor: data.next_cursor ?? '',
      activities,
    };
  }

  /** List the Activity views/tabs via `slackcli activity views`. */
  async getViews(): Promise<ActivityViewsResponse> {
    const data = await this.slack.runJson<RawActivityViews>([
      'activity',
      'views',
    ]);
    return { total: data.views?.length ?? 0, views: data.views ?? [] };
  }

  private async persistActivities(activities: Activity[]): Promise<void> {
    const pairs = activities
      .filter((a) => a.channelId && a.messageTs)
      .map((a) => ({ channelId: a.channelId!, messageTs: a.messageTs! }));

    const existing = await this.threads.findExistingMessages(pairs);
    const existingSet = new Set(
      existing.map((m) => `${m.channelId}:${m.ts}`),
    );

    const threadGroup = new Map<string, Activity[]>();
    const nonThreadActivities: Activity[] = [];

    for (const activity of activities) {
      if (!activity.channelId || !activity.messageTs) continue;
      if (existingSet.has(`${activity.channelId}:${activity.messageTs}`)) {
        continue;
      }

      if (activity.threadTs) {
        const key = `${activity.channelId}:${activity.threadTs}`;
        const list = threadGroup.get(key) ?? [];
        list.push(activity);
        threadGroup.set(key, list);
      } else {
        nonThreadActivities.push(activity);
      }
    }

    // Pull each unique thread once for the missing messages. This saves all
    // messages in the thread, including their text.
    for (const [key] of threadGroup) {
      const [channelId, threadTs] = key.split(':');
      try {
        await this.threads.pullThread(channelId, threadTs);
      } catch (err) {
        this.logger.error(
          `Failed to pull thread ${key}: ${(err as Error).message}`,
        );
      }
    }

    // For missing messages that are not part of a thread, fetch the single
    // message to get its text.
    for (const activity of nonThreadActivities) {
      try {
        await this.threads.fetchSingleMessage(
          activity.channelId!,
          activity.messageTs!,
        );
      } catch (err) {
        this.logger.error(
          `Failed to fetch message ${activity.channelId}:${activity.messageTs}: ${(err as Error).message}`,
        );
      }
    }
  }

  private async enrichWithText(activities: Activity[]): Promise<void> {
    const pairs = activities
      .filter((a) => a.channelId && a.messageTs)
      .map((a) => ({ channelId: a.channelId!, messageTs: a.messageTs! }));

    const textMap = await this.threads.getMessageTexts(pairs);
    for (const activity of activities) {
      if (!activity.channelId || !activity.messageTs) continue;
      activity.text =
        textMap.get(`${activity.channelId}:${activity.messageTs}`) ?? null;
    }
  }

  /**
   * Resolve each activity's `authorUserId` to a display name using the
   * `slack_users` cache (populated while pulling threads/messages). The
   * raw id is preserved on `authorUserId`; the name is exposed on
   * `authorUserName`.
   */
  private async enrichWithAuthorNames(activities: Activity[]): Promise<void> {
    const names = await this.users.resolveUserNames(
      activities.map((a) => a.authorUserId),
    );
    for (const activity of activities) {
      if (!activity.authorUserId) continue;
      activity.authorUserName = names.get(activity.authorUserId) ?? null;
    }
  }

  /**
   * Resolve each activity's `channelId` to a channel/conversation name using
   * the `slack_channels` cache. Cache misses trigger a conversations list
   * refresh through slackcli. The raw id is preserved on `channelId`; the
   * resolved display name is exposed on `channelName`.
   */
  private async enrichWithChannelNames(activities: Activity[]): Promise<void> {
    const names = await this.channels.resolveChannelNames(
      activities.map((a) => a.channelId),
    );
    for (const activity of activities) {
      if (!activity.channelId) continue;
      activity.channelName = names.get(activity.channelId) ?? null;
    }
  }

  private toActivity(raw: RawActivityItem): Activity {
    const item = raw.item ?? {};
    const msg = item.message;
    const thread = item.bundle_info?.payload?.thread_entry;
    const dmMsg = item.bundle_info?.payload?.dm_entry?.latest_message;
    const bundleMsg = item.bundle_info?.payload?.message;

    return {
      key: raw.key ?? '',
      type: item.type ?? 'unknown',
      isUnread: raw.is_unread ?? false,
      feedTs: raw.feed_ts ?? '',
      channelId:
        msg?.channel ??
        thread?.channel_id ??
        dmMsg?.channel ??
        bundleMsg?.channel ??
        item.generic_system_alert_payload?.click_target_id,
      threadTs: msg?.thread_ts ?? thread?.thread_ts,
      messageTs: msg?.ts ?? thread?.latest_ts ?? dmMsg?.ts ?? bundleMsg?.ts,
      authorUserId: msg?.author_user_id,
      reaction: item.reaction?.name,
      unreadCount: thread?.unread_msg_count,
    };
  }
}
