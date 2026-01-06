#!/usr/bin/env node
import { Command } from 'commander';
import path from 'path';
import { ProjectService } from '../application/registerProject';
import { TestExecutionService } from '../application/runTests';
import { SqliteRepository } from '../infrastructure/db/sqlite';
import { GitClient } from '../infrastructure/git/gitClient';
import { ReportGenerator } from '../infrastructure/reporting/reportGenerator';
import { registerCommand } from './commands/register';
import { registerGitCommand } from './commands/registerGit';
import { runCommand } from './commands/run';
import { historyCommand } from './commands/history';
import { runInfoCommand } from './commands/runInfo';

const program = new Command();
const version = resolveVersion();

program
  .name('qa-engine')
  .description('QA Engine CLI for multi-language unit tests')
  .version(version);

const repo = new SqliteRepository();
const git = new GitClient();
const reportGenerator = new ReportGenerator();
const projectService = new ProjectService(repo, git);
const testService = new TestExecutionService(repo, reportGenerator);

registerCommand(program, projectService);
registerGitCommand(program, projectService);
runCommand(program, repo, projectService, testService);
historyCommand(program, repo);
runInfoCommand(program, repo);

program.parseAsync(process.argv).catch((error: Error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 2;
});

function resolveVersion(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pkg = require(path.join(__dirname, '..', '..', 'package.json'));
    return pkg.version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}
