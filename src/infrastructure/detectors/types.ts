export interface DetectionResult {
  language: string;
  frameworks: string[];
  suggestedRunner?: string;
  suggestedCommand?: string;
  packageManager?: string;
}

export interface ProjectDetector {
  id: string;
  detect(projectPath: string): Promise<DetectionResult | null>;
}
