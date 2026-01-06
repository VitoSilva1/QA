import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { GitError } from '../../shared/errors';
import { ensureDir, pathExists } from '../../shared/filesystem';

export interface GitCloneResult {
  repoPath: string;
}

export class GitClient {
  async clone(url: string, branch?: string): Promise<GitCloneResult> {
    await this.ensureGitInstalled();
    const baseDir = path.join(os.homedir(), '.qa-engine', 'projects');
    await ensureDir(baseDir);

    const projectName = this.deriveProjectName(url);
    const repoPath = path.join(baseDir, projectName);
    if (await pathExists(repoPath)) {
      throw new GitError(`Destination already exists: ${repoPath}`);
    }

    const args = ['clone', url, repoPath];
    if (branch) {
      args.splice(1, 0, '--branch', branch);
    }

    await this.runGit(args, baseDir);
    return { repoPath };
  }

  private async ensureGitInstalled(): Promise<void> {
    try {
      await this.runGit(['--version'], process.cwd());
    } catch (error) {
      throw new GitError('git is not available in PATH', error as Error);
    }
  }

  private runGit(args: string[], cwd: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn('git', args, { cwd, stdio: 'ignore' });
      child.on('error', (err) => reject(err));
      child.on('close', (code) => {
        if (code === 0) return resolve();
        reject(new GitError(`git exited with code ${code}`));
      });
    });
  }

  private deriveProjectName(url: string): string {
    const withoutTrailing = url.replace(/\/$/, '');
    const base = path.basename(withoutTrailing);
    return base.endsWith('.git') ? base.slice(0, -4) : base;
  }
}
