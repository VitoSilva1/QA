import path from 'path';
import fs from 'fs';
import { Project } from '../../domain/Project';
import { ensureDir } from '../../shared/filesystem';
import { runProcess } from './runProcess';
import { RunnerOptions, RunnerResult, TestRunner } from './types';

export class PythonPytestRunner implements TestRunner {
  id = 'python-pytest';

  async run(project: Project, options: RunnerOptions): Promise<RunnerResult> {
    await ensureDir(options.outputDir);
    const outputFile = path.join(options.outputDir, 'junit.xml');

    const args = ['-m', 'pytest', `--junitxml=${outputFile}`];
    const { stdout, stderr, exitCode } = await runProcess('python', args, project.path, options);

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
