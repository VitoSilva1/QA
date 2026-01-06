import fs from 'fs';
import { XMLParser } from 'fast-xml-parser';
import { NormalizedTestResult, TestSuiteResult, TestTotals } from '../../domain/TestResult';
import { ParseError } from '../../shared/errors';

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export class TrxParser {
  private parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });

  parse(filePath: string, projectId: string, runId: string, startedAt: string, durationMs: number): NormalizedTestResult {
    try {
      const xml = fs.readFileSync(filePath, 'utf-8');
      const parsed = this.parser.parse(xml);
      const resultsRoot = parsed.TestRun?.Results?.UnitTestResult;
      const results = asArray(resultsRoot);

      const suite: TestSuiteResult = {
        name: 'dotnet',
        cases: results.map((result: any) => {
          const outcome = String(result.outcome ?? '').toLowerCase();
          const status = outcome === 'passed' ? 'passed' : outcome === 'skipped' ? 'skipped' : 'failed';
          return {
            name: result.testName ?? 'unnamed',
            status,
            durationMs: this.parseDuration(result.duration),
            failureMessage: result.Output?.ErrorInfo?.Message
          };
        })
      };

      const suites = [suite];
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
      throw new ParseError(`Failed to parse TRX: ${filePath}`, error as Error);
    }
  }

  private parseDuration(duration?: string): number | undefined {
    if (!duration) return undefined;
    const parts = duration.split(':');
    if (parts.length !== 3) return undefined;
    const [hours, minutes, seconds] = parts;
    const totalSeconds = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
    return Number.isFinite(totalSeconds) ? totalSeconds * 1000 : undefined;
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
