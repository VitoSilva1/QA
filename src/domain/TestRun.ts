export interface TestRun {
  id: string;
  projectId: string;
  startedAt: string;
  durationMs: number;
  status: 'passed' | 'failed' | 'error';
  stdout: string;
  stderr: string;
  reportPathJson?: string;
  reportPathHtml?: string;
}
