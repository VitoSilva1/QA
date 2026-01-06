import path from 'path';
import fs from 'fs';
import { Project } from '../../domain/Project';
import { ensureDir } from '../../shared/filesystem';
import { runProcess } from './runProcess';
import { RunnerOptions, RunnerResult, TestRunner } from './types';

export class JsJestRunner implements TestRunner {
  id = 'js-jest';

  async run(project: Project, options: RunnerOptions): Promise<RunnerResult> {
    await ensureDir(options.outputDir);
    const outputFile = path.join(options.outputDir, 'jest.json');

    const args = ['jest', '--json', `--outputFile=${outputFile}`];
    const { stdout, stderr, exitCode } = await runProcess('npx', args, project.path, options);

    const outputFiles = (await this.safeExists(outputFile)) ? [outputFile] : [];
    return { stdout, stderr, exitCode, outputFiles };
  }

  private async safeExists(filePath: string): Promise<boolean> {
    try {
      await fs.promises.access(filePath, fs.constants.F_OK);
      return true;
    } catch {
      return false;
    }
  }
}
