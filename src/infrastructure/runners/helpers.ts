import path from 'path';
import { listFilesRecursive } from '../../shared/filesystem';

export async function findXmlReports(root: string): Promise<string[]> {
  const files = await listFilesRecursive(root, 6);
  return files.filter((file) => file.toLowerCase().endsWith('.xml'));
}

export function joinIfExists(base: string, relative: string): string {
  return path.join(base, relative);
}
