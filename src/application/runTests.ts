import path from 'path';
import os from 'os';
import { randomUUID } from 'crypto';
import { SqliteRepository } from '../infrastructure/db/sqlite';
import { buildRunners } from '../infrastructure/runners';
import { parseResultsFromFiles } from '../infrastructure/parsers';
import { ReportGenerator } from '../infrastructure/reporting/reportGenerator';
import { NormalizedTestResult } from '../domain/TestResult';
import { TestRun } from '../domain/TestRun';
import { NotFoundError, ValidationError } from '../shared/errors';
import { ensureDir } from '../shared/filesystem';

export interface RunTestsOptions {
  runnerId?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  outputDir?: string;
  env?: Record<string, string>;
  onStdout?: (chunk: string) => void;
  onStderr?: (chunk: string) => void;
}

export class TestExecutionService {
  constructor(private readonly repo: SqliteRepository, private readonly reportGenerator: ReportGenerator) {}

  async runTests(projectId: string, options: RunTestsOptions = {}): Promise<NormalizedTestResult> {
    const project = this.repo.getProjectById(projectId);
    if (!project) {
      throw new NotFoundError(`Project not found: ${projectId}`);
    }

    const runners = buildRunners();
    const runnerId = options.runnerId ?? project.suggestedRunner;
    if (!runnerId) {
      throw new ValidationError('No runner specified or detected for project');
    }

    const runner = runners.get(runnerId);
    if (!runner) {
      throw new ValidationError(`Runner not supported: ${runnerId}`);
    }

    const runId = randomUUID();
    const startedAt = new Date().toISOString();
    const outputDir = options.outputDir ?? path.join(os.homedir(), '.qa-engine', 'runs', runId);
    await ensureDir(outputDir);

    const start = Date.now();
    const { stdout, stderr, exitCode, outputFiles } = await runner.run(project, {
      timeoutMs: options.timeoutMs,
      signal: options.signal,
      outputDir,
      env: options.env,
      onStdout: options.onStdout,
      onStderr: options.onStderr
    });
    const durationMs = Date.now() - start;

    const status: TestRun['status'] = exitCode === 0 ? 'passed' : exitCode === null ? 'error' : 'failed';
    const run: TestRun = {
      id: runId,
      projectId: project.id,
      startedAt,
      durationMs,
      status,
      stdout,
      stderr
    };
    this.repo.insertRun(run);

    let normalized: NormalizedTestResult;
    if (outputFiles.length > 0) {
      normalized = parseResultsFromFiles(outputFiles, project.id, runId, startedAt, durationMs);
    } else {
      normalized = {
        projectId: project.id,
        runId,
        startedAt,
        durationMs,
        totals: { passed: 0, failed: 0, skipped: 0, total: 0 },
        suites: [],
        failures: []
      };
    }

    const reportPaths = await this.reportGenerator.generate(normalized, outputDir);
    this.repo.insertRunResult(runId, normalized, reportPaths.jsonPath, reportPaths.htmlPath);

    return normalized;
  }
}
