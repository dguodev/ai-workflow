import { Module } from '@nestjs/common';
import { SlackCliService } from './slackcli.service';

@Module({
  providers: [SlackCliService],
  exports: [SlackCliService],
})
export class SlackModule {}
