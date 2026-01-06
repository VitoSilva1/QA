import path from 'path';
import { Project } from '../../domain/Project';
import { runProcess } from './runProcess';
import { RunnerOptions, RunnerResult, TestRunner } from './types';
import { findXmlReports } from './helpers';

export class JavaGradleRunner implements TestRunner {
  id = 'java-gradle';

  async run(project: Project, options: RunnerOptions): Promise<RunnerResult> {
    const args = ['test'];
    const { stdout, stderr, exitCode } = await runProcess('./gradlew', args, project.path, options);

    const reportsDir = path.join(project.path, 'build', 'test-results', 'test');
    const outputFiles = await findXmlReports(reportsDir).catch(() => []);

    return { stdout, stderr, exitCode, outputFiles };
  }
}
