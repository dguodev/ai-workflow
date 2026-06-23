export interface SlackMessage {
  ts: string;
  thread_ts?: string;
  user?: string;
  text?: string;
  type?: string;
  reply_count?: number;
  reactions?: unknown[];
  bot_id?: string;
  blocks?: unknown[];
  attachments?: unknown[];
  files?: unknown[];
}

export interface RawThreadResponse {
  channel_id: string;
  message_count: number;
  messages: SlackMessage[];
  users?: Array<{
    id: string;
    name?: string;
    real_name?: string;
    email?: string;
  }>;
}

export interface RawSingleMessageResponse {
  channel_id: string;
  message: SlackMessage;
  users?: Array<{
    id: string;
    name?: string;
    real_name?: string;
    email?: string;
  }>;
}

export interface ThreadPullResponse {
  channelId: string;
  threadTs: string;
  messageCount: number;
  messages: ThreadMessage[];
}

export interface ThreadMessage {
  id: number;
  threadId: number | null;
  channelId: string;
  ts: string;
  threadTs: string | null;
  userId: string | null;
  userName?: string | null;
  text: string | null;
  type: string | null;
  replyCount: number | null;
  reactions: unknown | null;
  files: unknown | null;
  rawPayload: unknown;
  createdAt: Date;
  updatedAt: Date;
}
