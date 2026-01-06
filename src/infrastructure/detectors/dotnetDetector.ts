import path from 'path';
import { DetectionResult, ProjectDetector } from './types';
import { hasFileMatching } from './helpers';

export class DotnetDetector implements ProjectDetector {
  id = 'dotnet';

  async detect(projectPath: string): Promise<DetectionResult | null> {
    const hasSolution = await hasFileMatching(projectPath, (filePath) => filePath.endsWith('.sln'));
    const hasProject = await hasFileMatching(projectPath, (filePath) => filePath.endsWith('.csproj'));

    if (!hasSolution && !hasProject) return null;

    return {
      language: '.net',
      frameworks: [],
      suggestedRunner: 'dotnet',
      suggestedCommand: 'dotnet test --logger "trx;LogFileName=results.trx"'
    };
  }
}
