import { Module } from '@nestjs/common';
import { ChannelsModule } from '../channels/channels.module';
import { SlackModule } from '../slack/slack.module';
import { ThreadsModule } from '../threads/threads.module';
import { UsersModule } from '../users/users.module';
import { ActivitiesController } from './activities.controller';
import { ActivitiesService } from './activities.service';

@Module({
  imports: [SlackModule, ThreadsModule, UsersModule, ChannelsModule],
  controllers: [ActivitiesController],
  providers: [ActivitiesService],
})
export class ActivitiesModule {}
