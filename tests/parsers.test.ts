import os from 'os';
import path from 'path';
import fs from 'fs';
import { JUnitParser } from '../src/infrastructure/parsers/junitParser';
import { TrxParser } from '../src/infrastructure/parsers/trxParser';
import { JestJsonParser } from '../src/infrastructure/parsers/jestJsonParser';

const baseMeta = {
  projectId: 'p1',
  runId: 'r1',
  startedAt: new Date().toISOString(),
  durationMs: 1234
};

describe('Parsers', () => {
  test('JUnit parser normalizes totals', () => {
    const junit = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
  <testsuite name="suite1">
    <testcase name="case1" time="0.01" />
    <testcase name="case2" time="0.01">
      <failure>boom</failure>
    </testcase>
  </testsuite>
</testsuites>`;

    const filePath = path.join(os.tmpdir(), `junit-${Date.now()}.xml`);
    fs.writeFileSync(filePath, junit, 'utf-8');

    const parser = new JUnitParser();
    const result = parser.parse(filePath, baseMeta.projectId, baseMeta.runId, baseMeta.startedAt, baseMeta.durationMs);

    expect(result.totals.total).toBe(2);
    expect(result.totals.failed).toBe(1);
    expect(result.failures.length).toBe(1);
  });

  test('TRX parser normalizes totals', () => {
    const trx = `<?xml version="1.0" encoding="utf-8"?>
<TestRun>
  <Results>
    <UnitTestResult testName="case1" outcome="Passed" duration="00:00:01.000" />
    <UnitTestResult testName="case2" outcome="Failed" duration="00:00:01.000">
      <Output>
        <ErrorInfo>
          <Message>boom</Message>
        </ErrorInfo>
      </Output>
    </UnitTestResult>
  </Results>
</TestRun>`;

    const filePath = path.join(os.tmpdir(), `trx-${Date.now()}.trx`);
    fs.writeFileSync(filePath, trx, 'utf-8');

    const parser = new TrxParser();
    const result = parser.parse(filePath, baseMeta.projectId, baseMeta.runId, baseMeta.startedAt, baseMeta.durationMs);

    expect(result.totals.total).toBe(2);
    expect(result.totals.failed).toBe(1);
    expect(result.failures.length).toBe(1);
  });

  test('Jest JSON parser normalizes totals', () => {
    const jestJson = {
      numTotalTests: 3,
      numPassedTests: 2,
      numFailedTests: 1,
      numPendingTests: 0,
      testResults: [
        {
          name: 'suite1',
          assertionResults: [
            { title: 'case1', status: 'passed' },
            { title: 'case2', status: 'failed', failureMessages: ['boom'] },
            { title: 'case3', status: 'passed' }
          ]
        }
      ]
    };

    const filePath = path.join(os.tmpdir(), `jest-${Date.now()}.json`);
    fs.writeFileSync(filePath, JSON.stringify(jestJson), 'utf-8');

    const parser = new JestJsonParser();
    const result = parser.parse(filePath, baseMeta.projectId, baseMeta.runId, baseMeta.startedAt, baseMeta.durationMs);

    expect(result.totals.total).toBe(3);
    expect(result.totals.failed).toBe(1);
    expect(result.failures.length).toBe(1);
  });
});
