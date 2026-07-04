export interface RawSlackChannel {
  id: string;
  name?: string;
  is_channel?: boolean;
  is_group?: boolean;
  is_im?: boolean;
  is_mpim?: boolean;
  is_private?: boolean;
  is_archived?: boolean;
  is_member?: boolean;
  num_members?: number;
  user?: string;
}

export interface RawConversationListResponse {
  channel_count?: number;
  channels?: RawSlackChannel[];
  response_metadata?: {
    next_cursor?: string;
  };
}
