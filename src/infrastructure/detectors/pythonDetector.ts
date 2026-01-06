import fs from 'fs';
import path from 'path';
import { DetectionResult, ProjectDetector } from './types';
import { hasFile } from './helpers';

export class PythonDetector implements ProjectDetector {
  id = 'python';

  async detect(projectPath: string): Promise<DetectionResult | null> {
    const hasPyProject = await hasFile(projectPath, 'pyproject.toml');
    const hasRequirements = await hasFile(projectPath, 'requirements.txt');
    const hasPytestIni = await hasFile(projectPath, 'pytest.ini');

    if (!hasPyProject && !hasRequirements && !hasPytestIni) return null;

    const frameworks: string[] = [];
    if (hasPytestIni || (hasPyProject && (await this.fileContains(projectPath, 'pyproject.toml', 'pytest')))) {
      frameworks.push('pytest');
    }

    const suggestedRunner = frameworks.includes('pytest') ? 'python-pytest' : 'python-unittest';
    const suggestedCommand = frameworks.includes('pytest')
      ? 'python -m pytest --junitxml=./.qa-engine/junit.xml'
      : 'python -m unittest discover -v';

    return {
      language: 'python',
      frameworks,
      suggestedRunner,
      suggestedCommand
    };
  }

  private async fileContains(projectPath: string, fileName: string, text: string): Promise<boolean> {
    try {
      const content = await fs.promises.readFile(path.join(projectPath, fileName), 'utf-8');
      return content.includes(text);
    } catch {
      return false;
    }
  }
}
