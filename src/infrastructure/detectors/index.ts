import { DetectionResult } from './types';
import { PythonDetector } from './pythonDetector';
import { JavaDetector } from './javaDetector';
import { DotnetDetector } from './dotnetDetector';
import { JsDetector } from './jsDetector';

export interface DetectionSummary {
  languages: string[];
  frameworks: string[];
  packageManager?: string;
  suggestedRunner?: string;
  suggestedCommand?: string;
  raw: DetectionResult[];
}

export async function detectProject(projectPath: string): Promise<DetectionSummary> {
  const detectors = [new PythonDetector(), new JavaDetector(), new DotnetDetector(), new JsDetector()];
  const raw: DetectionResult[] = [];
  for (const detector of detectors) {
    const result = await detector.detect(projectPath);
    if (result) raw.push(result);
  }

  const languages = Array.from(new Set(raw.map((r) => r.language)));
  const frameworks = Array.from(new Set(raw.flatMap((r) => r.frameworks)));
  const packageManager = raw.map((r) => r.packageManager).find(Boolean);
  const suggested = raw.find((r) => r.suggestedRunner && r.suggestedCommand);

  return {
    languages,
    frameworks,
    packageManager,
    suggestedRunner: suggested?.suggestedRunner,
    suggestedCommand: suggested?.suggestedCommand,
    raw
  };
}
