import { spawn } from 'child_process';
import { ProcessError } from '../../shared/errors';

export async function runProcess(
  command: string,
  args: string[],
  cwd: string,
  options: {
    timeoutMs?: number;
    signal?: AbortSignal;
    env?: Record<string, string>;
    onStdout?: (chunk: string) => void;
    onStderr?: (chunk: string) => void;
  }
): Promise<{ stdout: string; stderr: string; exitCode: number | null }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env: { ...process.env, ...options.env } });
    let stdout = '';
    let stderr = '';
    let timeout: NodeJS.Timeout | undefined;

    if (child.stdout) {
      child.stdout.on('data', (data) => {
        const chunk = data.toString();
        stdout += chunk;
        options.onStdout?.(chunk);
      });
    }
    if (child.stderr) {
      child.stderr.on('data', (data) => {
        const chunk = data.toString();
        stderr += chunk;
        options.onStderr?.(chunk);
      });
    }

    const onAbort = () => {
      child.kill('SIGTERM');
    };

    if (options.signal) {
      if (options.signal.aborted) onAbort();
      options.signal.addEventListener('abort', onAbort, { once: true });
    }

    if (options.timeoutMs) {
      timeout = setTimeout(() => {
        child.kill('SIGTERM');
      }, options.timeoutMs);
    }

    child.on('error', (error) => {
      if (timeout) clearTimeout(timeout);
      reject(new ProcessError(`Failed to start process: ${command}`, error));
    });

    child.on('close', (code) => {
      if (timeout) clearTimeout(timeout);
      resolve({ stdout, stderr, exitCode: code });
    });
  });
}
