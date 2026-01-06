import path from 'path';
import { randomUUID } from 'crypto';
import { Project } from '../domain/Project';
import { SqliteRepository } from '../infrastructure/db/sqlite';
import { detectProject } from '../infrastructure/detectors';
import { GitClient } from '../infrastructure/git/gitClient';
import { ValidationError } from '../shared/errors';
import { isDirEmpty, isReadableDir } from '../shared/filesystem';

export interface RegisterProjectOptions {
  name?: string;
  tags?: string[];
}

export class ProjectService {
  constructor(private readonly repo: SqliteRepository, private readonly git: GitClient) {}

  async registerProjectFromPath(projectPath: string, options: RegisterProjectOptions = {}): Promise<Project> {
    if (!(await isReadableDir(projectPath))) {
      throw new ValidationError('Project path must be an existing readable directory');
    }
    if (await isDirEmpty(projectPath)) {
      throw new ValidationError('Project path must not be empty');
    }

    const existing = this.repo.getProjectByPath(projectPath);
    if (existing) return existing;

    const detection = await detectProject(projectPath);
    const project: Project = {
      id: randomUUID(),
      name: options.name ?? path.basename(projectPath),
      path: projectPath,
      source: 'local',
      createdAt: new Date().toISOString(),
      languages: detection.languages,
      frameworks: detection.frameworks,
      tags: options.tags,
      packageManager: detection.packageManager,
      suggestedRunner: detection.suggestedRunner,
      suggestedCommand: detection.suggestedCommand
    };

    await this.repo.insertProject(project);
    return project;
  }

  async registerProjectFromGit(url: string, branch?: string, options: RegisterProjectOptions = {}): Promise<Project> {
    const { repoPath } = await this.git.clone(url, branch);
    return this.registerProjectFromPath(repoPath, options);
  }
}
