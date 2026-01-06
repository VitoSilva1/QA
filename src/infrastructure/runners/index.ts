import { TestRunner } from './types';
import { PythonPytestRunner } from './pythonPytestRunner';
import { PythonUnittestRunner } from './pythonUnittestRunner';
import { JavaMavenRunner } from './javaMavenRunner';
import { JavaGradleRunner } from './javaGradleRunner';
import { DotnetRunner } from './dotnetRunner';
import { JsJestRunner } from './jsJestRunner';
import { JsVitestRunner } from './jsVitestRunner';

export function buildRunners(): Map<string, TestRunner> {
  const runners: TestRunner[] = [
    new PythonPytestRunner(),
    new PythonUnittestRunner(),
    new JavaMavenRunner(),
    new JavaGradleRunner(),
    new DotnetRunner(),
    new JsJestRunner(),
    new JsVitestRunner()
  ];
  return new Map(runners.map((runner) => [runner.id, runner]));
}
