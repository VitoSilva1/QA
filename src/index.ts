export { ProjectService } from './application/registerProject';
export { TestExecutionService } from './application/runTests';
export { SqliteRepository } from './infrastructure/db/sqlite';
export { GitClient } from './infrastructure/git/gitClient';
export { ReportGenerator } from './infrastructure/reporting/reportGenerator';
export * from './domain/Project';
export * from './domain/TestRun';
export * from './domain/TestResult';
export * from './shared/errors';
