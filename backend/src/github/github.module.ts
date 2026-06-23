import { Module } from '@nestjs/common';
import { GitHubCliService } from './githubcli.service';

@Module({
  providers: [GitHubCliService],
  exports: [GitHubCliService],
})
export class GitHubModule {}
