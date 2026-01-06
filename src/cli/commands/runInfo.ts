import { Command } from 'commander';
import kleur from 'kleur';
import { SqliteRepository } from '../../infrastructure/db/sqlite';
import { printJson, printHeading, printKeyValue } from '../utils';

export function runInfoCommand(program: Command, repo: SqliteRepository): void {
  program
    .command('run-info')
    .argument('<runId>', 'Run id')
    .option('--json', 'Output JSON')
    .action((runId: string, options: { json?: boolean }) => {
      const info = repo.getRunInfo(runId);
      if (!info) {
        throw new Error(`Run not found: ${runId}`);
      }

      if (options.json) {
        printJson(info);
        return;
      }

      printHeading('Run details');
      printKeyValue('Run:', info.run.id);
      printKeyValue('Project:', info.run.projectId);
      printKeyValue('Status:', info.run.status);
      printKeyValue('Started:', info.run.startedAt);
      printKeyValue('Duration:', `${info.run.durationMs}ms`);
      if (info.totals) {
        printKeyValue('Totals:', `passed ${info.totals.passed}, failed ${info.totals.failed}, skipped ${info.totals.skipped}`);
      }
      if (info.reportPathJson) {
        printKeyValue('report.json:', info.reportPathJson);
      }
      if (info.reportPathHtml) {
        printKeyValue('report.html:', info.reportPathHtml);
      }

      if (info.failures && info.failures.length > 0) {
        process.stdout.write(`\n${kleur.red('Failures')}:\n`);
        for (const failure of info.failures.slice(0, 5)) {
          process.stdout.write(`- ${kleur.red(failure.test ?? 'unknown')}: ${failure.message}\n`);
        }
      }
    });
}
