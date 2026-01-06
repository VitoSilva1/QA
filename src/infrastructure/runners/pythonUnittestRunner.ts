import { Project } from '../../domain/Project';
import { runProcess } from './runProcess';
import { RunnerOptions, RunnerResult, TestRunner } from './types';

export class PythonUnittestRunner implements TestRunner {
  id = 'python-unittest';

  async run(project: Project, options: RunnerOptions): Promise<RunnerResult> {
    const args = ['-m', 'unittest', 'discover', '-v'];
    const { stdout, stderr, exitCode } = await runProcess('python', args, project.path, options);

    return { stdout, stderr, exitCode, outputFiles: [] };
  }
}
