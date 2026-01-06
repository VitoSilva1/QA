import { Project } from '../../domain/Project';

export interface RunnerOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  outputDir: string;
  env?: Record<string, string>;
  onStdout?: (chunk: string) => void;
  onStderr?: (chunk: string) => void;
}

export interface RunnerResult {
  stdout: string;
  stderr: string;
  exitCode: number | null;
  outputFiles: string[];
}

export interface TestRunner {
  id: string;
  run(project: Project, options: RunnerOptions): Promise<RunnerResult>;
}
