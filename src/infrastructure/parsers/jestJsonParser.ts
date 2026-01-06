import fs from 'fs';
import { NormalizedTestResult, TestSuiteResult, TestTotals } from '../../domain/TestResult';
import { ParseError } from '../../shared/errors';

export class JestJsonParser {
  parse(filePath: string, projectId: string, runId: string, startedAt: string, durationMs: number): NormalizedTestResult {
    try {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const data = JSON.parse(raw);

      const suites = this.extractSuites(data);
      const totals = this.extractTotals(data, suites);

      return {
        projectId,
        runId,
        startedAt,
        durationMs,
        totals,
        suites,
        failures: this.collectFailures(suites)
      };
    } catch (error) {
      throw new ParseError(`Failed to parse Jest/Vitest JSON: ${filePath}`, error as Error);
    }
  }

  private extractSuites(data: any): TestSuiteResult[] {
    const testResults = data.testResults ?? data.results ?? [];
    return testResults.map((suite: any) => {
      const cases = (suite.assertionResults ?? suite.tests ?? []).map((testCase: any) => {
        const status = this.normalizeStatus(testCase.status ?? testCase.result);
        return {
          name: testCase.title ?? testCase.fullName ?? testCase.name ?? 'unnamed',
          status,
          durationMs: testCase.duration ?? testCase.durationMs,
          failureMessage: testCase.failureMessages?.join('\n') ?? testCase.failureMessage
        };
      });
      return {
        name: suite.name ?? suite.file ?? 'suite',
        cases
      };
    });
  }

  private extractTotals(data: any, suites: TestSuiteResult[]): TestTotals {
    if (data.numTotalTests !== undefined) {
      return {
        total: data.numTotalTests,
        passed: data.numPassedTests ?? 0,
        failed: data.numFailedTests ?? 0,
        skipped: data.numPendingTests ?? 0
      };
    }

    let passed = 0;
    let failed = 0;
    let skipped = 0;
    let total = 0;

    for (const suite of suites) {
      for (const testCase of suite.cases) {
        total += 1;
        if (testCase.status === 'passed') passed += 1;
        if (testCase.status === 'failed') failed += 1;
        if (testCase.status === 'skipped') skipped += 1;
      }
    }

    return { passed, failed, skipped, total };
  }

  private normalizeStatus(status: string): 'passed' | 'failed' | 'skipped' {
    const value = String(status).toLowerCase();
    if (value === 'passed' || value === 'pass') return 'passed';
    if (value === 'pending' || value === 'skipped') return 'skipped';
    return 'failed';
  }

  private collectFailures(suites: TestSuiteResult[]) {
    const failures = [] as NormalizedTestResult['failures'];
    for (const suite of suites) {
      for (const testCase of suite.cases) {
        if (testCase.status === 'failed') {
          failures.push({
            suite: suite.name,
            test: testCase.name,
            message: testCase.failureMessage ?? 'Test failed'
          });
        }
      }
    }
    return failures;
  }
}
