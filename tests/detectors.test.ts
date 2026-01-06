import os from 'os';
import path from 'path';
import fs from 'fs';
import { detectProject } from '../src/infrastructure/detectors';

async function createTempProject(files: Record<string, string>): Promise<string> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'qa-engine-'));
  for (const [name, content] of Object.entries(files)) {
    const filePath = path.join(dir, name);
    await fs.promises.writeFile(filePath, content, 'utf-8');
  }
  return dir;
}

describe('Project detection', () => {
  test('detects python pytest', async () => {
    const projectPath = await createTempProject({
      'pyproject.toml': '[tool.pytest.ini_options]\n'
    });

    const detection = await detectProject(projectPath);
    expect(detection.languages).toContain('python');
    expect(detection.frameworks).toContain('pytest');
  });

  test('detects JS with jest', async () => {
    const projectPath = await createTempProject({
      'package.json': '{"name":"demo"}',
      'jest.config.js': 'module.exports = {}'
    });

    const detection = await detectProject(projectPath);
    expect(detection.languages).toContain('javascript');
    expect(detection.frameworks).toContain('jest');
  });
});
