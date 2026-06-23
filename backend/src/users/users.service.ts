import { Inject, Injectable } from '@nestjs/common';
import { inArray } from 'drizzle-orm';
import { Database, DRIZZLE } from '../db/db.provider';
import { slackUsers } from '../db/schema';
import { RawSlackUser } from './user.types';

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /**
   * Upsert a batch of Slack users (as returned in the `users` array of
   * slackcli conversation responses) into the `slack_users` cache table.
   * Unknown/null fields are preserved from the existing row where possible.
   */
  async upsertUsers(users: RawSlackUser[] | undefined): Promise<void> {
    if (!users || users.length === 0) return;

    for (const u of users) {
      if (!u.id) continue;
      await this.db
        .insert(slackUsers)
        .values({
          id: u.id,
          name: u.name ?? null,
          realName: u.real_name ?? null,
          email: u.email ?? null,
        })
        .onConflictDoUpdate({
          target: slackUsers.id,
          set: {
            name: u.name ?? null,
            realName: u.real_name ?? null,
            email: u.email ?? null,
            updatedAt: new Date(),
          },
        });
    }
  }

  /**
   * Resolve a set of Slack user ids to their display names. Returns a map
   * keyed by user id. The display name prefers `real_name`, falls back to
   * `name`, and is null when the user is unknown.
   */
  async resolveUserNames(
    userIds: Array<string | null | undefined>,
  ): Promise<Map<string, string | null>> {
    const result = new Map<string, string | null>();
    const ids = Array.from(
      new Set(userIds.filter((id): id is string => Boolean(id))),
    );
    if (ids.length === 0) return result;

    const rows = await this.db
      .select({
        id: slackUsers.id,
        name: slackUsers.name,
        realName: slackUsers.realName,
      })
      .from(slackUsers)
      .where(inArray(slackUsers.id, ids));

    for (const row of rows) {
      result.set(row.id, row.realName || row.name || null);
    }
    return result;
  }

  /**
   * Resolve a single user id to its display name, or null when unknown.
   */
  async resolveUserName(
    userId: string | null | undefined,
  ): Promise<string | null> {
    if (!userId) return null;
    const map = await this.resolveUserNames([userId]);
    return map.get(userId) ?? null;
  }
}
