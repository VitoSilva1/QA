"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const junitParser_1 = require("../src/infrastructure/parsers/junitParser");
const trxParser_1 = require("../src/infrastructure/parsers/trxParser");
const jestJsonParser_1 = require("../src/infrastructure/parsers/jestJsonParser");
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
        const filePath = path_1.default.join(os_1.default.tmpdir(), `junit-${Date.now()}.xml`);
        fs_1.default.writeFileSync(filePath, junit, 'utf-8');
        const parser = new junitParser_1.JUnitParser();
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
        const filePath = path_1.default.join(os_1.default.tmpdir(), `trx-${Date.now()}.trx`);
        fs_1.default.writeFileSync(filePath, trx, 'utf-8');
        const parser = new trxParser_1.TrxParser();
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
        const filePath = path_1.default.join(os_1.default.tmpdir(), `jest-${Date.now()}.json`);
        fs_1.default.writeFileSync(filePath, JSON.stringify(jestJson), 'utf-8');
        const parser = new jestJsonParser_1.JestJsonParser();
        const result = parser.parse(filePath, baseMeta.projectId, baseMeta.runId, baseMeta.startedAt, baseMeta.durationMs);
        expect(result.totals.total).toBe(3);
        expect(result.totals.failed).toBe(1);
        expect(result.failures.length).toBe(1);
    });
});
