import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ActivitiesService } from './activities.service';
import { ChannelsService } from '../channels/channels.service';

test('getActivities enriches activity channel ids with channel names', async () => {
  const slack = {
    runJson: async () => ({
      item_count: 1,
      items: [
        {
          is_unread: true,
          feed_ts: '1782255987.376069',
          key: 'at_user-C123-1782255987.376069',
          item: {
            type: 'at_user',
            message: {
              ts: '1782255987.376069',
              channel: 'C123',
              author_user_id: 'U123',
            },
          },
        },
      ],
      next_cursor: '',
    }),
  };
  const threads = {
    findExistingMessages: async () => [{ channelId: 'C123', ts: '1782255987.376069' }],
    getMessageTexts: async () => new Map([['C123:1782255987.376069', 'hello']]),
  };
  const users = {
    resolveUserNames: async () => new Map([['U123', 'Alice']]),
  };
  const channels: Pick<ChannelsService, 'resolveChannelNames'> = {
    resolveChannelNames: async () => new Map([['C123', 'general']]),
  };

  const service = new ActivitiesService(slack as any, threads as any, users as any, channels as any);

  const response = await service.getActivities({ limit: 1 });

  assert.equal(response.activities[0].channelId, 'C123');
  assert.equal(response.activities[0].channelName, 'general');
  assert.equal(response.activities[0].authorUserName, 'Alice');
  assert.equal(response.activities[0].text, 'hello');
});
