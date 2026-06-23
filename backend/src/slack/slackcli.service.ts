import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const execFileAsync = promisify(execFile);

/**
 * Thin wrapper around the `slackcli` binary.
 *
 * slackcli prints spinner/status output to stderr and the actual payload as
 * JSON to stdout (when `--json` is supported by the subcommand), so we only
 * parse stdout here.
 */
@Injectable()
export class SlackCliService {
  private readonly logger = new Logger(SlackCliService.name);
  private readonly binPath: string;
  private readonly workspace?: string;

  constructor(private readonly config: ConfigService) {
    this.binPath =
      this.config.get<string>('SLACKCLI_BIN') ??
      '/Users/mark/playgroud/slackcli/dist/slackcli';
    this.workspace = this.config.get<string>('SLACK_WORKSPACE');
  }

  /**
   * Run a slackcli command and return its raw stdout.
   */
  async runRaw(args: string[]): Promise<string> {
    const finalArgs = this.withWorkspace(args);
    this.logger.debug(`exec: ${this.binPath} ${finalArgs.join(' ')}`);

    try {
      const { stdout } = await execFileAsync(this.binPath, finalArgs, {
        maxBuffer: 1024 * 1024 * 64, // 64 MB, Slack history can be large
      });
      return stdout;
    } catch (err) {
      const e = err as NodeJS.ErrnoException & { stderr?: string };
      const detail = e.stderr?.trim() || e.message;
      this.logger.error(`slackcli failed: ${detail}`);
      throw new InternalServerErrorException(`slackcli failed: ${detail}`);
    }
  }

  /**
   * Run a slackcli command (appending `--json`) and parse its JSON output.
   */
  async runJson<T>(args: string[]): Promise<T> {
    const stdout = await this.runRaw([...args, '--json']);
    return this.parseJson<T>(stdout);
  }

  private withWorkspace(args: string[]): string[] {
    if (this.workspace && !args.includes('--workspace')) {
      return [...args, '--workspace', this.workspace];
    }
    return args;
  }

  private parseJson<T>(stdout: string): T {
    const start = stdout.search(/[[{]/);
    if (start === -1) {
      throw new InternalServerErrorException(
        'slackcli returned no JSON payload',
      );
    }
    try {
      return JSON.parse(stdout.slice(start)) as T;
    } catch {
      throw new InternalServerErrorException(
        'Failed to parse slackcli JSON output',
      );
    }
  }
}
