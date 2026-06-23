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
 * Thin wrapper around the `gh` (GitHub CLI) binary.
 *
 * `gh` writes any human-oriented output to stderr and the JSON payload to
 * stdout when `--json` is passed, so we only parse stdout here.
 */
@Injectable()
export class GitHubCliService {
  private readonly logger = new Logger(GitHubCliService.name);
  private readonly binPath: string;

  constructor(private readonly config: ConfigService) {
    this.binPath = this.config.get<string>('GH_BIN') ?? 'gh';
  }

  /**
   * Run a `gh` command and return its raw stdout.
   */
  async runRaw(args: string[]): Promise<string> {
    this.logger.debug(`exec: ${this.binPath} ${args.join(' ')}`);

    try {
      const { stdout } = await execFileAsync(this.binPath, args, {
        maxBuffer: 1024 * 1024 * 64, // 64 MB
      });
      return stdout;
    } catch (err) {
      const e = err as NodeJS.ErrnoException & { stderr?: string };
      const detail = e.stderr?.trim() || e.message;
      this.logger.error(`gh failed: ${detail}`);
      throw new InternalServerErrorException(`gh failed: ${detail}`);
    }
  }

  /**
   * Run a `gh` command and parse its JSON output.
   */
  async runJson<T>(args: string[]): Promise<T> {
    const stdout = await this.runRaw(args);
    return this.parseJson<T>(stdout);
  }

  private parseJson<T>(stdout: string): T {
    const start = stdout.search(/[[{]/);
    if (start === -1) {
      throw new InternalServerErrorException('gh returned no JSON payload');
    }
    try {
      return JSON.parse(stdout.slice(start)) as T;
    } catch {
      throw new InternalServerErrorException(
        'Failed to parse gh JSON output',
      );
    }
  }
}
