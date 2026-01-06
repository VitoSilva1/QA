import fs from 'fs';
import path from 'path';
import { listFilesRecursive } from '../../shared/filesystem';

export async function hasFile(projectPath: string, fileName: string): Promise<boolean> {
  try {
    const target = path.join(projectPath, fileName);
    await fs.promises.access(target, fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

export async function hasFileMatching(projectPath: string, predicate: (filePath: string) => boolean): Promise<boolean> {
  const files = await listFilesRecursive(projectPath, 3);
  return files.some(predicate);
}

export async function readPackageManager(projectPath: string): Promise<string | undefined> {
  if (await hasFile(projectPath, 'pnpm-lock.yaml')) return 'pnpm';
  if (await hasFile(projectPath, 'yarn.lock')) return 'yarn';
  if (await hasFile(projectPath, 'package-lock.json')) return 'npm';
  return undefined;
}
