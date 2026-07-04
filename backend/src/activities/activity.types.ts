/** A single message reference inside an activity item. */
export interface ActivityMessage {
  ts?: string;
  channel?: string;
  thread_ts?: string;
  author_user_id?: string;
  is_broadcast?: boolean;
}

/** Raw activity item from slackcli `activity feed --json`. */
export interface RawActivityItem {
  is_unread?: boolean;
  feed_ts?: string;
  key?: string;
  is_archived?: boolean;
  item?: {
    type?: string;
    message?: ActivityMessage;
    reaction?: { user?: string; name?: string };
    bundle_info?: {
      payload?: {
        thread_entry?: {
          channel_id?: string;
          thread_ts?: string;
          latest_ts?: string;
          unread_msg_count?: number;
        };
        dm_entry?: { latest_message?: ActivityMessage };
        message?: ActivityMessage;
      };
    };
    generic_system_alert_payload?: { click_target_id?: string };
  };
}

/** Raw payload of slackcli `activity feed --json`. */
export interface RawActivityFeed {
  item_count: number;
  items: RawActivityItem[];
  next_cursor?: string;
}

/** Normalized activity returned by the REST API. */
export interface Activity {
  key: string;
  type: string;
  isUnread: boolean;
  feedTs: string;
  channelId?: string;
  channelName?: string | null;
  threadTs?: string;
  messageTs?: string;
  authorUserId?: string;
  authorUserName?: string | null;
  text?: string | null;
  reaction?: string;
  unreadCount?: number;
}

export interface ActivitiesResponse {
  total: number;
  unread: number;
  nextCursor: string;
  activities: Activity[];
}

/** A saved Activity view/tab from slackcli `activity views --json`. */
export interface ActivityView {
  id: string;
  name: string;
  view_type: string;
  position?: string;
  sort?: string;
  density?: string;
  emoji?: string | null;
  filters?: {
    entry_types?: string[];
    priority_only?: boolean;
  };
}

export interface RawActivityViews {
  view_count: number;
  views: ActivityView[];
}

export interface ActivityViewsResponse {
  total: number;
  views: ActivityView[];
}
