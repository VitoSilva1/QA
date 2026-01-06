import fs from 'fs';
import path from 'path';
import { NormalizedTestResult } from '../../domain/TestResult';
import { ensureDir } from '../../shared/filesystem';

export interface ReportPaths {
  jsonPath: string;
  htmlPath: string;
}

export class ReportGenerator {
  async generate(result: NormalizedTestResult, outputDir: string): Promise<ReportPaths> {
    await ensureDir(outputDir);
    const jsonPath = path.join(outputDir, 'report.json');
    const htmlPath = path.join(outputDir, 'report.html');

    await fs.promises.writeFile(jsonPath, JSON.stringify(result, null, 2), 'utf-8');
    await fs.promises.writeFile(htmlPath, this.renderHtml(result), 'utf-8');

    return { jsonPath, htmlPath };
  }

  private renderHtml(result: NormalizedTestResult): string {
    const { totals, suites, failures } = result;
    const failureItems = failures
      .map((failure) => `<li><strong>${escapeHtml(failure.test ?? 'unknown')}</strong> - ${escapeHtml(failure.message)}</li>`)
      .join('');

    const suiteItems = suites
      .map((suite) => {
        const cases = suite.cases
          .map((testCase) => {
            const statusClass = testCase.status;
            return `<li class="case ${statusClass}">${escapeHtml(testCase.name)} (${statusClass})</li>`;
          })
          .join('');
        return `<section><h3>${escapeHtml(suite.name)}</h3><ul>${cases}</ul></section>`;
      })
      .join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>QA Engine Report</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 24px; color: #1b1b1b; }
    .summary { display: flex; gap: 16px; margin-bottom: 24px; }
    .card { padding: 12px 16px; border: 1px solid #ddd; border-radius: 6px; }
    .failures { background: #ffecec; padding: 12px; border-radius: 6px; }
    .case.passed { color: #1a7f37; }
    .case.failed { color: #b42318; }
    .case.skipped { color: #996404; }
  </style>
</head>
<body>
  <h1>QA Engine Report</h1>
  <div class="summary">
    <div class="card">Passed: ${totals.passed}</div>
    <div class="card">Failed: ${totals.failed}</div>
    <div class="card">Skipped: ${totals.skipped}</div>
    <div class="card">Total: ${totals.total}</div>
  </div>
  <section class="failures">
    <h2>Failures</h2>
    <ul>${failureItems || '<li>None</li>'}</ul>
  </section>
  <section>
    <h2>Suites</h2>
    ${suiteItems}
  </section>
</body>
</html>`;
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
