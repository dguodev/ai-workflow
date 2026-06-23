import { Module } from '@nestjs/common';
import { SlackModule } from '../slack/slack.module';
import { UsersModule } from '../users/users.module';
import { ThreadsController } from './threads.controller';
import { ThreadsService } from './threads.service';

@Module({
  imports: [SlackModule, UsersModule],
  controllers: [ThreadsController],
  providers: [ThreadsService],
  exports: [ThreadsService],
})
export class ThreadsModule {}
