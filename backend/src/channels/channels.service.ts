import { Inject, Injectable, Logger } from '@nestjs/common';
import { inArray } from 'drizzle-orm';
import { Database, DRIZZLE } from '../db/db.provider';
import { slackChannels } from '../db/schema';
import { SlackCliService } from '../slack/slackcli.service';
import { RawSlackChannel } from './channel.types';

@Injectable()
export class ChannelsService {
  private readonly logger = new Logger(ChannelsService.name);

  constructor(
    private readonly slack: SlackCliService,
    @Inject(DRIZZLE) private readonly db: Database,
  ) {}

  /** Upsert a batch of Slack conversations into the slack_channels cache. */
  async upsertChannels(channels: RawSlackChannel[] | undefined): Promise<void> {
    if (!channels || channels.length === 0) return;

    for (const channel of channels) {
      if (!channel.id) continue;
      await this.db
        .insert(slackChannels)
        .values({
          id: channel.id,
          name: channel.name ?? null,
          isChannel: channel.is_channel ?? null,
          isGroup: channel.is_group ?? null,
          isIm: channel.is_im ?? null,
          isMpim: channel.is_mpim ?? null,
          isPrivate: channel.is_private ?? null,
          isArchived: channel.is_archived ?? null,
          userId: channel.user ?? null,
        })
        .onConflictDoUpdate({
          target: slackChannels.id,
          set: {
            name: channel.name ?? null,
            isChannel: channel.is_channel ?? null,
            isGroup: channel.is_group ?? null,
            isIm: channel.is_im ?? null,
            isMpim: channel.is_mpim ?? null,
            isPrivate: channel.is_private ?? null,
            isArchived: channel.is_archived ?? null,
            userId: channel.user ?? null,
            updatedAt: new Date(),
          },
        });
    }
  }

  /**
   * Resolve Slack channel/conversation ids to names. Cache misses trigger a
   * slackcli conversations list refresh, then the cache is queried again.
   */
  async resolveChannelNames(
    channelIds: Array<string | null | undefined>,
  ): Promise<Map<string, string | null>> {
    const ids = Array.from(
      new Set(channelIds.filter((id): id is string => Boolean(id))),
    );
    const result = new Map<string, string | null>();
    if (ids.length === 0) return result;

    await this.fillFromCache(ids, result);
    const missing = ids.filter((id) => !result.has(id));
    if (missing.length > 0) {
      await this.refreshChannels(missing);
      await this.fillFromCache(missing, result);
    }

    for (const id of ids) {
      if (!result.has(id)) result.set(id, null);
    }
    return result;
  }

  private async fillFromCache(
    ids: string[],
    result: Map<string, string | null>,
  ): Promise<void> {
    if (ids.length === 0) return;
    const rows = await this.db
      .select({ id: slackChannels.id, name: slackChannels.name })
      .from(slackChannels)
      .where(inArray(slackChannels.id, ids));

    for (const row of rows) {
      result.set(row.id, row.name ?? null);
    }
  }

  private async refreshChannels(wantedIds: string[]): Promise<void> {
    let resolved = 0;
    for (const channelId of wantedIds) {
      try {
        const data = await this.slack.runJson<{ channel?: RawSlackChannel }>([
          'conversations',
          'info',
          channelId,
        ]);
        if (data.channel) {
          await this.upsertChannels([data.channel]);
          resolved += 1;
        }
      } catch (err) {
        this.logger.warn(
          `Failed to resolve Slack channel ${channelId}: ${(err as Error).message}`,
        );
      }
    }

    this.logger.debug(
      `Refreshed Slack channel cache; resolved ${resolved}/${wantedIds.length} requested ids`,
    );
  }
}
