import { Module } from '@nestjs/common';
import { SlackModule } from '../slack/slack.module';
import { ChannelsService } from './channels.service';

@Module({
  imports: [SlackModule],
  providers: [ChannelsService],
  exports: [ChannelsService],
})
export class ChannelsModule {}
