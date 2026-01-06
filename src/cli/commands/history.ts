import { Command } from 'commander';
import kleur from 'kleur';
import { SqliteRepository } from '../../infrastructure/db/sqlite';
import { printJson, printHeading, printKeyValue } from '../utils';

export function historyCommand(program: Command, repo: SqliteRepository): void {
  program
    .command('history')
    .option('--project <id>', 'Filter by project id')
    .option('--last <count>', 'Limit results', (value) => Number(value))
    .option('--json', 'Output JSON')
    .action((options: { project?: string; last?: number; json?: boolean }) => {
      const limit = options.last ?? 20;
      const runs = repo.listRuns(limit, options.project);

      if (options.json) {
        printJson(runs);
        return;
      }

      printHeading('Run history');
      if (runs.length === 0) {
        process.stdout.write(`${kleur.gray('No runs found')}\n`);
        return;
      }

      for (const entry of runs) {
        const run = entry.run;
        const totals = entry.totals;
        printKeyValue('Run:', run.id);
        printKeyValue('Project:', run.projectId);
        printKeyValue('Status:', run.status);
        if (totals) {
          printKeyValue('Totals:', `passed ${totals.passed}, failed ${totals.failed}, skipped ${totals.skipped}`);
        }
        printKeyValue('Started:', run.startedAt);
        process.stdout.write('\n');
      }
    });
}
