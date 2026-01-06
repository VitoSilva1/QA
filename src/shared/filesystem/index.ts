import fs from 'fs';
import path from 'path';

export async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.promises.access(targetPath, fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

export async function isReadableDir(targetPath: string): Promise<boolean> {
  try {
    const stat = await fs.promises.stat(targetPath);
    if (!stat.isDirectory()) return false;
    await fs.promises.access(targetPath, fs.constants.R_OK);
    return true;
  } catch {
    return false;
  }
}

export async function ensureDir(targetPath: string): Promise<void> {
  await fs.promises.mkdir(targetPath, { recursive: true });
}

export async function isDirEmpty(targetPath: string): Promise<boolean> {
  const entries = await fs.promises.readdir(targetPath);
  return entries.length === 0;
}

export async function listFilesRecursive(root: string, maxDepth = 5): Promise<string[]> {
  const results: string[] = [];
  async function walk(current: string, depth: number): Promise<void> {
    if (depth > maxDepth) return;
    const entries = await fs.promises.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(full, depth + 1);
      } else {
        results.push(full);
      }
    }
  }
  await walk(root, 0);
  return results;
}

export function basenameWithoutExt(filePath: string): string {
  return path.basename(filePath, path.extname(filePath));
}
