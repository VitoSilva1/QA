import path from 'path';
import { NormalizedTestResult } from '../../domain/TestResult';
import { JUnitParser } from './junitParser';
import { TrxParser } from './trxParser';
import { JestJsonParser } from './jestJsonParser';
import { ParseError } from '../../shared/errors';

export function parseResultsFromFiles(
  files: string[],
  projectId: string,
  runId: string,
  startedAt: string,
  durationMs: number
): NormalizedTestResult {
  const junit = new JUnitParser();
  const trx = new TrxParser();
  const jest = new JestJsonParser();

  const sorted = [...files].sort();
  for (const file of sorted) {
    const ext = path.extname(file).toLowerCase();
    if (ext === '.trx') {
      return trx.parse(file, projectId, runId, startedAt, durationMs);
    }
    if (ext === '.xml') {
      return junit.parse(file, projectId, runId, startedAt, durationMs);
    }
    if (ext === '.json') {
      return jest.parse(file, projectId, runId, startedAt, durationMs);
    }
  }

  throw new ParseError('No supported result files found');
}
