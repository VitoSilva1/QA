export interface TestTotals {
  passed: number;
  failed: number;
  skipped: number;
  total: number;
}

export interface TestFailure {
  suite?: string;
  test?: string;
  message: string;
  stack?: string;
}

export interface TestCaseResult {
  name: string;
  status: 'passed' | 'failed' | 'skipped';
  durationMs?: number;
  failureMessage?: string;
}

export interface TestSuiteResult {
  name: string;
  cases: TestCaseResult[];
}

export interface NormalizedTestResult {
  projectId: string;
  runId: string;
  startedAt: string;
  durationMs: number;
  totals: TestTotals;
  suites: TestSuiteResult[];
  failures: TestFailure[];
}
