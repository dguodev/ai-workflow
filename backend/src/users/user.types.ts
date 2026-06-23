/** Raw user object returned by slackcli in the `users` array of conversation
 * responses (`conversations read` / `conversations get`). */
export interface RawSlackUser {
  id: string;
  name?: string;
  real_name?: string;
  email?: string;
}

/** Cached Slack user as stored in the `slack_users` table. */
export interface SlackUser {
  id: string;
  name: string | null;
  realName: string | null;
  email: string | null;
  createdAt: Date;
  updatedAt: Date;
}
