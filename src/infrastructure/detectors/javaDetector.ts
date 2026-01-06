import { DetectionResult, ProjectDetector } from './types';
import { hasFile } from './helpers';

export class JavaDetector implements ProjectDetector {
  id = 'java';

  async detect(projectPath: string): Promise<DetectionResult | null> {
    const hasPom = await hasFile(projectPath, 'pom.xml');
    const hasGradle = await hasFile(projectPath, 'build.gradle') || (await hasFile(projectPath, 'build.gradle.kts'));

    if (!hasPom && !hasGradle) return null;

    const frameworks: string[] = [];
    const suggestedRunner = hasPom ? 'java-maven' : 'java-gradle';
    const suggestedCommand = hasPom ? 'mvn test' : './gradlew test';

    return {
      language: 'java',
      frameworks,
      suggestedRunner,
      suggestedCommand
    };
  }
}
