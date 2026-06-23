import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ActivitiesModule } from './activities/activities.module';
import { DbModule } from './db/db.module';
import { PullRequestsModule } from './pull-requests/pull-requests.module';
import { ThreadsModule } from './threads/threads.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DbModule,
    ActivitiesModule,
    ThreadsModule,
    PullRequestsModule,
  ],
})
export class AppModule {}
