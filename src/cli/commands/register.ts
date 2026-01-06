import { Command } from 'commander';
import path from 'path';
import { ProjectService } from '../../application/registerProject';
import { parseTags, printJson, printHeading, printKeyValue } from '../utils';

export function registerCommand(program: Command, projectService: ProjectService): void {
  program
    .command('register')
    .argument('<projectPath>', 'Path to local project')
    .option('--name <project-name>', 'Override project name')
    .option('--tags <tags>', 'Comma-separated tags')
    .option('--json', 'Output JSON')
    .action(async (projectPath: string, options: { name?: string; tags?: string; json?: boolean }) => {
      const resolved = path.resolve(process.cwd(), projectPath);
      const project = await projectService.registerProjectFromPath(resolved, {
        name: options.name,
        tags: parseTags(options.tags)
      });

      if (options.json) {
        printJson(project);
        return;
      }

      printHeading('Project registered');
      printKeyValue('ID:', project.id);
      printKeyValue('Name:', project.name);
      printKeyValue('Path:', project.path);
      printKeyValue('Languages:', project.languages.join(', ') || 'unknown');
      printKeyValue('Frameworks:', project.frameworks.join(', ') || 'unknown');
    });
}
