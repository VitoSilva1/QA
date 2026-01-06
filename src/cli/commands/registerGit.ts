import { Command } from 'commander';
import { ProjectService } from '../../application/registerProject';
import { parseTags, printJson, printHeading, printKeyValue } from '../utils';

export function registerGitCommand(program: Command, projectService: ProjectService): void {
  program
    .command('register-git')
    .argument('<repoUrl>', 'Git repository URL')
    .option('--branch <branch>', 'Git branch to checkout')
    .option('--name <project-name>', 'Override project name')
    .option('--tags <tags>', 'Comma-separated tags')
    .option('--json', 'Output JSON')
    .action(
      async (
        repoUrl: string,
        options: { branch?: string; name?: string; tags?: string; json?: boolean }
      ) => {
        const project = await projectService.registerProjectFromGit(repoUrl, options.branch, {
          name: options.name,
          tags: parseTags(options.tags)
        });

        if (options.json) {
          printJson(project);
          return;
        }

        printHeading('Project registered from Git');
        printKeyValue('ID:', project.id);
        printKeyValue('Name:', project.name);
        printKeyValue('Path:', project.path);
        printKeyValue('Languages:', project.languages.join(', ') || 'unknown');
        printKeyValue('Frameworks:', project.frameworks.join(', ') || 'unknown');
      }
    );
}
