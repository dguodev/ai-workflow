import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, or } from 'drizzle-orm';
import { Database, DRIZZLE } from '../db/db.provider';
import { messages, threads } from '../db/schema';
import { SlackCliService } from '../slack/slackcli.service';
import { UsersService } from '../users/users.service';
import {
  RawSingleMessageResponse,
  RawThreadResponse,
  ThreadMessage,
  ThreadPullResponse,
} from './thread.types';

@Injectable()
export class ThreadsService {
  constructor(
    private readonly slack: SlackCliService,
    private readonly users: UsersService,
    @Inject(DRIZZLE) private readonly db: Database,
  ) {}

  /**
   * Pull a thread from Slack via slackcli and persist the parent thread
   * plus every message/reply to the database. Existing records are upserted.
   */
  async pullThread(
    channelId: string,
    threadTs: string,
  ): Promise<ThreadPullResponse> {
    const raw = await this.slack.runJson<RawThreadResponse>([
      'conversations',
      'read',
      channelId,
      '--thread-ts',
      threadTs,
      '--json',
    ]);

    await this.users.upsertUsers(raw.users);

    const parent = raw.messages[0];
    const [thread] = await this.db
      .insert(threads)
      .values({
        channelId,
        threadTs,
        parentMessageTs: parent?.ts,
        replyCount: parent?.reply_count,
        rawPayload: parent,
      })
      .onConflictDoUpdate({
        target: [threads.channelId, threads.threadTs],
        set: {
          parentMessageTs: parent?.ts,
          replyCount: parent?.reply_count,
          rawPayload: parent,
          updatedAt: new Date(),
        },
      })
      .returning();

    const distinctUsers = new Set(
      raw.messages.map((m) => m.user).filter(Boolean),
    );
    await this.db
      .update(threads)
      .set({ participantCount: distinctUsers.size })
      .where(eq(threads.id, thread.id));

    for (const msg of raw.messages) {
      await this.db
        .insert(messages)
        .values({
          threadId: thread.id,
          channelId,
          ts: msg.ts,
          threadTs: msg.thread_ts,
          userId: msg.user,
          text: msg.text,
          type: msg.type,
          replyCount: msg.reply_count,
          reactions: msg.reactions,
          files: msg.files,
          rawPayload: msg,
        })
        .onConflictDoUpdate({
          target: [messages.channelId, messages.ts],
          set: {
            threadId: thread.id,
            threadTs: msg.thread_ts,
            userId: msg.user,
            text: msg.text,
            type: msg.type,
            replyCount: msg.reply_count,
            reactions: msg.reactions,
            files: msg.files,
            rawPayload: msg,
            updatedAt: new Date(),
          },
        });
    }

    const saved = await this.db.query.messages.findMany({
      where: eq(messages.threadId, thread.id),
      orderBy: asc(messages.ts),
    });

    const enriched = await this.withUserNames(saved);

    return {
      channelId: raw.channel_id,
      threadTs,
      messageCount: enriched.length,
      messages: enriched,
    };
  }

  /**
   * Fetch a single message by channel + timestamp and persist it to the
   * database. If the message belongs to a thread, the parent thread row is
   * also created/updated.
   */
  async fetchSingleMessage(
    channelId: string,
    messageTs: string,
  ): Promise<ThreadMessage | null> {
    const raw = await this.slack.runJson<RawSingleMessageResponse>([
      'conversations',
      'get',
      channelId,
      messageTs,
      '--json',
    ]);

    await this.users.upsertUsers(raw.users);

    const msg = raw.message;
    if (!msg || !msg.ts) return null;

    const threadTs = msg.thread_ts;
    let threadId: number | null = null;

    if (threadTs) {
      const [thread] = await this.db
        .insert(threads)
        .values({
          channelId,
          threadTs,
          parentMessageTs: threadTs,
          replyCount: msg.reply_count,
          rawPayload: msg,
        })
        .onConflictDoUpdate({
          target: [threads.channelId, threads.threadTs],
          set: {
            parentMessageTs: threadTs,
            replyCount: msg.reply_count,
            rawPayload: msg,
            updatedAt: new Date(),
          },
        })
        .returning();
      threadId = thread.id;
    }

    const [saved] = await this.db
      .insert(messages)
      .values({
        threadId,
        channelId,
        ts: msg.ts,
        threadTs,
        userId: msg.user,
        text: msg.text,
        type: msg.type,
        replyCount: msg.reply_count,
        reactions: msg.reactions,
        files: msg.files,
        rawPayload: msg,
      })
      .onConflictDoUpdate({
        target: [messages.channelId, messages.ts],
        set: {
          threadId,
          threadTs,
          userId: msg.user,
          text: msg.text,
          type: msg.type,
          replyCount: msg.reply_count,
          reactions: msg.reactions,
          files: msg.files,
          rawPayload: msg,
          updatedAt: new Date(),
        },
      })
      .returning();

    return this.withUserName(saved);
  }

  /**
   * Return the channel/timestamp pairs that already exist in the messages
   * table. Used by the activity feed to avoid re-fetching known messages.
   */
  async findExistingMessages(
    pairs: Array<{ channelId: string; messageTs: string }>,
  ): Promise<Array<{ channelId: string; ts: string }>> {
    if (pairs.length === 0) return [];

    const conditions = pairs.map((p) =>
      and(eq(messages.channelId, p.channelId), eq(messages.ts, p.messageTs)),
    );

    return this.db
      .select({ channelId: messages.channelId, ts: messages.ts })
      .from(messages)
      .where(or(...conditions));
  }

  /**
   * Look up saved message text for a list of channel/timestamp pairs.
   * Returns a map keyed by `channelId:ts`.
   */
  async getMessageTexts(
    pairs: Array<{ channelId: string; messageTs: string }>,
  ): Promise<Map<string, string | null>> {
    const result = new Map<string, string | null>();
    if (pairs.length === 0) return result;

    const conditions = pairs.map((p) =>
      and(eq(messages.channelId, p.channelId), eq(messages.ts, p.messageTs)),
    );

    const rows = await this.db
      .select({ channelId: messages.channelId, ts: messages.ts, text: messages.text })
      .from(messages)
      .where(or(...conditions));

    for (const row of rows) {
      result.set(`${row.channelId}:${row.ts}`, row.text ?? null);
    }
    return result;
  }

  /**
   * Return all persisted messages for a given internal thread id, ordered
   * by Slack timestamp (oldest first). User ids are resolved to display
   * names via the `slack_users` cache.
   */
  async getMessagesByThreadId(threadId: number): Promise<ThreadMessage[]> {
    const saved = await this.db.query.messages.findMany({
      where: eq(messages.threadId, threadId),
      orderBy: asc(messages.ts),
    });
    return this.withUserNames(saved);
  }

  /**
   * Resolve user ids to display names for a list of messages and attach
   * the result to each message's `userName` field.
   */
  private async withUserNames(msgs: ThreadMessage[]): Promise<ThreadMessage[]> {
    const names = await this.users.resolveUserNames(msgs.map((m) => m.userId));
    return msgs.map((m) => ({ ...m, userName: names.get(m.userId ?? '') ?? null }));
  }

  private async withUserName(msg: ThreadMessage): Promise<ThreadMessage> {
    const userName = await this.users.resolveUserName(msg.userId);
    return { ...msg, userName };
  }
}
