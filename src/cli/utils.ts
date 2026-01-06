import path from 'path';
import kleur from 'kleur';

export function parseKeyValuePairs(values: string[] | undefined): Record<string, string> {
  const env: Record<string, string> = {};
  if (!values) return env;
  for (const value of values) {
    const [key, ...rest] = value.split('=');
    if (!key || rest.length === 0) {
      throw new Error(`Invalid env format: ${value}. Expected KEY=VALUE`);
    }
    env[key] = rest.join('=');
  }
  return env;
}

export function parseTags(input?: string): string[] | undefined {
  if (!input) return undefined;
  const tags = input
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
  return tags.length ? tags : undefined;
}

export function resolveOutputDir(output?: string): string | undefined {
  if (!output) return undefined;
  return path.resolve(process.cwd(), output);
}

export class Spinner {
  private timer?: NodeJS.Timeout;
  private frame = 0;
  private isActive = false;
  private text = '';
  private readonly frames = ['-', '\\', '|', '/'];

  start(text: string): void {
    if (this.isActive) return;
    this.isActive = true;
    this.text = text;
    this.timer = setInterval(() => {
      const frame = this.frames[this.frame % this.frames.length];
      this.frame += 1;
      process.stdout.write(`\r${frame} ${text}`);
    }, 120);
  }

  stop(message?: string): void {
    if (!this.isActive) return;
    this.isActive = false;
    if (this.timer) clearInterval(this.timer);
    process.stdout.write(`\r${message ?? ''}\n`);
  }

  succeed(message: string): void {
    this.stop(`${kleur.green('✔')} ${message}`);
  }

  fail(message: string): void {
    this.stop(`${kleur.red('✖')} ${message}`);
  }
}

export function formatDuration(ms: number): string {
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(2)}s`;
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return `${minutes}m ${remaining.toFixed(1)}s`;
}

export function printJson(data: unknown): void {
  process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
}

export function printHeading(text: string): void {
  process.stdout.write(`${kleur.bold(text)}\n`);
}

export function printKeyValue(label: string, value: string): void {
  process.stdout.write(`${kleur.gray(label)} ${value}\n`);
}

export function printWarning(message: string): void {
  process.stderr.write(`${kleur.yellow('⚠')} ${message}\n`);
}
