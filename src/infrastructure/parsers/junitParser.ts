import fs from 'fs';
import { XMLParser } from 'fast-xml-parser';
import { NormalizedTestResult, TestSuiteResult, TestTotals } from '../../domain/TestResult';
import { ParseError } from '../../shared/errors';

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export class JUnitParser {
  private parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });

  parse(filePath: string, projectId: string, runId: string, startedAt: string, durationMs: number): NormalizedTestResult {
    try {
      const xml = fs.readFileSync(filePath, 'utf-8');
      const parsed = this.parser.parse(xml);
      const root = parsed.testsuites ?? parsed.testsuite;
      const suites = this.extractSuites(root);
      const totals = this.computeTotals(suites);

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
      throw new ParseError(`Failed to parse JUnit XML: ${filePath}`, error as Error);
    }
  }

  private extractSuites(root: any): TestSuiteResult[] {
    if (!root) return [];
    const suitesRaw = root.testsuite ? asArray(root.testsuite) : asArray(root);
    return suitesRaw.map((suite: any) => {
      const casesRaw = asArray(suite.testcase);
      const cases = casesRaw.map((testCase: any) => {
        const hasFailure = Boolean(testCase.failure) || Boolean(testCase.error);
        const hasSkipped = Boolean(testCase.skipped);
        const status = hasSkipped ? 'skipped' : hasFailure ? 'failed' : 'passed';
        const message = testCase.failure?.['#text'] ?? testCase.error?.['#text'];
        return {
          name: testCase.name ?? 'unnamed',
          status,
          durationMs: testCase.time ? Number(testCase.time) * 1000 : undefined,
          failureMessage: message
        };
      });

      return {
        name: suite.name ?? 'suite',
        cases
      };
    });
  }

  private computeTotals(suites: TestSuiteResult[]): TestTotals {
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
