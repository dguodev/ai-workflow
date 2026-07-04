import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

export const slackActivities = pgTable('slack_activities', {
  id: serial('id').primaryKey(),
  key: varchar('key', { length: 255 }).notNull().unique(),
  type: varchar('type', { length: 100 }).notNull(),
  isUnread: boolean('is_unread').notNull().default(true),
  feedTs: varchar('feed_ts', { length: 50 }).notNull(),
  channelId: varchar('channel_id', { length: 50 }),
  threadTs: varchar('thread_ts', { length: 50 }),
  messageTs: varchar('message_ts', { length: 50 }),
  authorUserId: varchar('author_user_id', { length: 50 }),
  reaction: varchar('reaction', { length: 100 }),
  unreadCount: integer('unread_count'),
  rawPayload: jsonb('raw_payload'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const threads = pgTable(
  'threads',
  {
    id: serial('id').primaryKey(),
    channelId: varchar('channel_id', { length: 50 }).notNull(),
    threadTs: varchar('thread_ts', { length: 50 }).notNull(),
    parentMessageTs: varchar('parent_message_ts', { length: 50 }),
    replyCount: integer('reply_count'),
    participantCount: integer('participant_count'),
    unreadCount: integer('unread_count'),
    lastReadTs: varchar('last_read_ts', { length: 50 }),
    rawPayload: jsonb('raw_payload'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueChannelThread: uniqueIndex('threads_channel_thread_ts_idx').on(
      table.channelId,
      table.threadTs,
    ),
  }),
);

export const messages = pgTable(
  'messages',
  {
    id: serial('id').primaryKey(),
    threadId: integer('thread_id').references(() => threads.id, {
      onDelete: 'cascade',
    }),
    channelId: varchar('channel_id', { length: 50 }).notNull(),
    ts: varchar('ts', { length: 50 }).notNull(),
    threadTs: varchar('thread_ts', { length: 50 }),
    userId: varchar('user_id', { length: 50 }),
    text: text('text'),
    type: varchar('type', { length: 50 }),
    replyCount: integer('reply_count'),
    reactions: jsonb('reactions'),
    files: jsonb('files'),
    rawPayload: jsonb('raw_payload').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueChannelTs: uniqueIndex('messages_channel_ts_idx').on(
      table.channelId,
      table.ts,
    ),
    threadTsIdx: uniqueIndex('messages_thread_ts_idx').on(
      table.threadId,
      table.ts,
    ),
  }),
);

export const slackUsers = pgTable('slack_users', {
  id: varchar('id', { length: 50 }).primaryKey(),
  name: varchar('name', { length: 255 }),
  realName: varchar('real_name', { length: 255 }),
  email: varchar('email', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const slackChannels = pgTable('slack_channels', {
  id: varchar('id', { length: 50 }).primaryKey(),
  name: varchar('name', { length: 255 }),
  isChannel: boolean('is_channel'),
  isGroup: boolean('is_group'),
  isIm: boolean('is_im'),
  isMpim: boolean('is_mpim'),
  isPrivate: boolean('is_private'),
  isArchived: boolean('is_archived'),
  userId: varchar('user_id', { length: 50 }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const pullRequests = pgTable(
  'pull_requests',
  {
    id: serial('id').primaryKey(),
    repo: varchar('repo', { length: 100 }).notNull(),
    number: integer('number').notNull(),
    title: varchar('title', { length: 500 }),
    url: varchar('url', { length: 500 }),
    authorLogin: varchar('author_login', { length: 100 }),
    authorName: varchar('author_name', { length: 255 }),
    state: varchar('state', { length: 20 }),
    labels: jsonb('labels'),
    baseRefName: varchar('base_ref_name', { length: 200 }),
    headRefName: varchar('head_ref_name', { length: 200 }),
    additions: integer('additions'),
    deletions: integer('deletions'),
    changedFiles: integer('changed_files'),
    sizeLabel: varchar('size_label', { length: 20 }),
    openedAt: timestamp('opened_at', { withTimezone: true }),
    lastReviewAt: timestamp('last_review_at', { withTimezone: true }),
    githubUpdatedAt: timestamp('github_updated_at', { withTimezone: true }),
    rawPayload: jsonb('raw_payload'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueRepoNumber: uniqueIndex('pull_requests_repo_number_idx').on(
      table.repo,
      table.number,
    ),
  }),
);

export const threadsRelations = relations(threads, ({ many }) => ({
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  thread: one(threads, {
    fields: [messages.threadId],
    references: [threads.id],
  }),
}));
