import { DetectionResult, ProjectDetector } from './types';
import { hasFile, readPackageManager } from './helpers';

export class JsDetector implements ProjectDetector {
  id = 'js';

  async detect(projectPath: string): Promise<DetectionResult | null> {
    const hasPackage = await hasFile(projectPath, 'package.json');
    if (!hasPackage) return null;

    const hasJestConfig =
      (await hasFile(projectPath, 'jest.config.js')) ||
      (await hasFile(projectPath, 'jest.config.ts')) ||
      (await hasFile(projectPath, 'jest.config.cjs'));

    const hasVitestConfig =
      (await hasFile(projectPath, 'vitest.config.js')) ||
      (await hasFile(projectPath, 'vitest.config.ts')) ||
      (await hasFile(projectPath, 'vitest.config.mjs'));

    const frameworks: string[] = [];
    if (hasJestConfig) frameworks.push('jest');
    if (hasVitestConfig) frameworks.push('vitest');

    let suggestedRunner: string | undefined;
    let suggestedCommand: string | undefined;

    if (frameworks.includes('vitest')) {
      suggestedRunner = 'js-vitest';
      suggestedCommand = 'npx vitest run --reporter=json --outputFile=./.qa-engine/jest.json';
    } else if (frameworks.includes('jest')) {
      suggestedRunner = 'js-jest';
      suggestedCommand = 'npx jest --json --outputFile=./.qa-engine/jest.json';
    }

    const packageManager = await readPackageManager(projectPath);

    return {
      language: 'javascript',
      frameworks,
      suggestedRunner,
      suggestedCommand,
      packageManager
    };
  }
}
