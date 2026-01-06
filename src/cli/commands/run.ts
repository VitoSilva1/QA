import { Command } from 'commander';
import path from 'path';
import kleur from 'kleur';
import { ProjectService } from '../../application/registerProject';
import { TestExecutionService } from '../../application/runTests';
import { SqliteRepository } from '../../infrastructure/db/sqlite';
import { isReadableDir } from '../../shared/filesystem';
import { parseKeyValuePairs, resolveOutputDir, Spinner, formatDuration, printJson, printWarning } from '../utils';

const runnerMap: Record<string, string> = {
  pytest: 'python-pytest',
  unittest: 'python-unittest',
  jest: 'js-jest',
  vitest: 'js-vitest',
  dotnet: 'dotnet',
  maven: 'java-maven',
  gradle: 'java-gradle'
};

export function runCommand(
  program: Command,
  repo: SqliteRepository,
  projectService: ProjectService,
  testService: TestExecutionService
): void {
  program
    .command('run')
    .argument('<projectIdOrPath>', 'Project id or path')
    .option('--only <scope>', 'backend|frontend (TODO)')
    .option('--runner <runner>', 'pytest|unittest|jest|vitest|dotnet|maven|gradle')
    .option('--timeout <seconds>', 'Timeout in seconds', (value) => Number(value))
    .option('--env <key=value>', 'Environment variables', collect, [])
    .option('--parallel', 'Parallel execution (TODO)')
    .option('--json', 'Output JSON')
    .option('--html-report', 'Print HTML report path')
    .option('--output <dir>', 'Output directory for reports')
    .action(async (projectIdOrPath: string, options: RunOptions) => {
      if (options.parallel) {
        printWarning('Parallel execution is not implemented yet (TODO).');
      }
      if (options.only) {
        printWarning('Scope filtering is not implemented yet (TODO).');
      }

      let projectId = projectIdOrPath;
      const resolved = path.resolve(process.cwd(), projectIdOrPath);
      if (await isReadableDir(resolved)) {
        const existing = repo.getProjectByPath(resolved);
        const project = existing ?? (await projectService.registerProjectFromPath(resolved));
        projectId = project.id;
      }

      const env = parseKeyValuePairs(options.env);
      const runnerId = options.runner ? runnerMap[options.runner] : undefined;
      if (options.runner && !runnerId) {
        throw new Error(`Unsupported runner: ${options.runner}`);
      }

      const spinner = new Spinner();
      let spinnerStoppedForOutput = false;
      spinner.start('Running tests...');

      const result = await testService.runTests(projectId, {
        runnerId,
        timeoutMs: options.timeout ? options.timeout * 1000 : undefined,
        outputDir: resolveOutputDir(options.output),
        env,
        onStdout: (chunk) => {
          if (!spinnerStoppedForOutput) {
            spinner.stop('');
            spinnerStoppedForOutput = true;
          }
          process.stdout.write(chunk);
        },
        onStderr: (chunk) => {
          if (!spinnerStoppedForOutput) {
            spinner.stop('');
            spinnerStoppedForOutput = true;
          }
          process.stderr.write(chunk);
        }
      });

      if (!spinnerStoppedForOutput) {
        spinner.succeed('Tests finished');
      }

      const runInfo = repo.getRunInfo(result.runId);

      if (options.json) {
        printJson({ result, reports: runInfo ? { json: runInfo.reportPathJson, html: runInfo.reportPathHtml } : {} });
        setExitCode(result.totals.failed);
        return;
      }

      printSummary(result, options.htmlReport ? runInfo?.reportPathHtml : undefined, runInfo?.reportPathJson);
      setExitCode(result.totals.failed);
    });
}

interface RunOptions {
  only?: string;
  runner?: string;
  timeout?: number;
  env?: string[];
  parallel?: boolean;
  json?: boolean;
  htmlReport?: boolean;
  output?: string;
}

function collect(value: string, previous: string[]): string[] {
  return previous.concat([value]);
}

function printSummary(result: { totals: { passed: number; failed: number; skipped: number; total: number }; durationMs: number; failures: Array<{ test?: string; message: string; stack?: string }> }, htmlPath?: string, jsonPath?: string): void {
  process.stdout.write(`\n${kleur.green('✔')} passed: ${result.totals.passed}\n`);
  process.stdout.write(`${kleur.red('✖')} failed: ${result.totals.failed}\n`);
  process.stdout.write(`${kleur.yellow('⚠')} skipped: ${result.totals.skipped}\n`);
  process.stdout.write(`${kleur.gray('⏱')} duration: ${formatDuration(result.durationMs)}\n`);

  if (jsonPath) {
    process.stdout.write(`${kleur.gray('report.json:')} ${jsonPath}\n`);
  }
  if (htmlPath) {
    process.stdout.write(`${kleur.gray('report.html:')} ${htmlPath}\n`);
  }

  if (result.failures.length > 0) {
    process.stdout.write(`\n${kleur.red('Failures')}:\n`);
    for (const failure of result.failures.slice(0, 5)) {
      const name = failure.test ?? 'unknown';
      process.stdout.write(`- ${kleur.red(name)}: ${failure.message}\n`);
      if (failure.stack) {
        process.stdout.write(`${abbreviateStack(failure.stack)}\n`);
      }
    }
    if (result.failures.length > 5) {
      process.stdout.write(`${kleur.gray(`...and ${result.failures.length - 5} more`)}\n`);
    }
  }
}

function abbreviateStack(stack: string): string {
  const lines = stack.split('\n').slice(0, 5).join('\n');
  return kleur.gray(lines);
}

function setExitCode(failed: number): void {
  process.exitCode = failed > 0 ? 1 : 0;
}
