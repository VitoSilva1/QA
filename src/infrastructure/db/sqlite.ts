import path from 'path';
import os from 'os';
import fs from 'fs';
import Database from 'better-sqlite3';
import { DbError } from '../../shared/errors';
import { Project } from '../../domain/Project';
import { TestRun } from '../../domain/TestRun';
import { NormalizedTestResult } from '../../domain/TestResult';
import { ensureDir } from '../../shared/filesystem';
import { TestTotals, TestSuiteResult, TestFailure } from '../../domain/TestResult';

export class SqliteRepository {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const baseDir = path.join(os.homedir(), '.qa-engine');
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
    this.db = new Database(dbPath ?? path.join(baseDir, 'qa-engine.db'));
    this.init();
  }

  private init(): void {
    try {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS projects (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          path TEXT NOT NULL,
          source TEXT NOT NULL,
          createdAt TEXT NOT NULL,
          languages TEXT,
          frameworks TEXT,
          tags TEXT,
          packageManager TEXT,
          suggestedRunner TEXT,
          suggestedCommand TEXT
        );

        CREATE TABLE IF NOT EXISTS project_configs (
          id TEXT PRIMARY KEY,
          projectId TEXT NOT NULL,
          configJson TEXT NOT NULL,
          createdAt TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS runs (
          id TEXT PRIMARY KEY,
          projectId TEXT NOT NULL,
          startedAt TEXT NOT NULL,
          durationMs INTEGER NOT NULL,
          status TEXT NOT NULL,
          stdout TEXT,
          stderr TEXT
        );

        CREATE TABLE IF NOT EXISTS run_results (
          id TEXT PRIMARY KEY,
          runId TEXT NOT NULL,
          totalsJson TEXT NOT NULL,
          suitesJson TEXT NOT NULL,
          failuresJson TEXT NOT NULL,
          reportPathJson TEXT,
          reportPathHtml TEXT
        );
      `);
      this.tryAddColumn('projects', 'tags', 'TEXT');
    } catch (error) {
      throw new DbError('Failed to initialize database schema', error as Error);
    }
  }

  private tryAddColumn(table: string, column: string, type: string): void {
    try {
      this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type};`);
    } catch {
      // Column already exists or cannot be added; ignore for MVP.
    }
  }

  async insertProject(project: Project): Promise<void> {
    try {
      await ensureDir(path.dirname(this.db.name));
      const stmt = this.db.prepare(`
        INSERT INTO projects (
          id, name, path, source, createdAt,
          languages, frameworks, tags, packageManager, suggestedRunner, suggestedCommand
        ) VALUES (
          @id, @name, @path, @source, @createdAt,
          @languages, @frameworks, @tags, @packageManager, @suggestedRunner, @suggestedCommand
        );
      `);
      stmt.run({
        ...project,
        languages: JSON.stringify(project.languages),
        frameworks: JSON.stringify(project.frameworks),
        tags: JSON.stringify(project.tags ?? [])
      });
    } catch (error) {
      throw new DbError('Failed to insert project', error as Error);
    }
  }

  getProjectById(projectId: string): Project | null {
    try {
      const stmt = this.db.prepare('SELECT * FROM projects WHERE id = ?');
      const row = stmt.get(projectId);
      if (!row) return null;
      return this.mapProject(row);
    } catch (error) {
      throw new DbError('Failed to load project', error as Error);
    }
  }

  getProjectByPath(projectPath: string): Project | null {
    try {
      const stmt = this.db.prepare('SELECT * FROM projects WHERE path = ?');
      const row = stmt.get(projectPath);
      if (!row) return null;
      return this.mapProject(row);
    } catch (error) {
      throw new DbError('Failed to load project by path', error as Error);
    }
  }

  insertRun(run: TestRun): void {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO runs (id, projectId, startedAt, durationMs, status, stdout, stderr)
        VALUES (@id, @projectId, @startedAt, @durationMs, @status, @stdout, @stderr);
      `);
      stmt.run(run);
    } catch (error) {
      throw new DbError('Failed to insert run', error as Error);
    }
  }

  insertRunResult(runId: string, result: NormalizedTestResult, reportPathJson?: string, reportPathHtml?: string): void {
    try {
      const stmt = this.db.prepare(`
        INSERT INTO run_results (id, runId, totalsJson, suitesJson, failuresJson, reportPathJson, reportPathHtml)
        VALUES (@id, @runId, @totalsJson, @suitesJson, @failuresJson, @reportPathJson, @reportPathHtml);
      `);
      stmt.run({
        id: result.runId,
        runId,
        totalsJson: JSON.stringify(result.totals),
        suitesJson: JSON.stringify(result.suites),
        failuresJson: JSON.stringify(result.failures),
        reportPathJson,
        reportPathHtml
      });
    } catch (error) {
      throw new DbError('Failed to insert run result', error as Error);
    }
  }

  listRuns(limit = 20, projectId?: string): Array<{
    run: TestRun;
    totals?: TestTotals;
    reportPathJson?: string;
    reportPathHtml?: string;
  }> {
    try {
      const stmt = projectId
        ? this.db.prepare(
            `SELECT runs.*, run_results.totalsJson, run_results.reportPathJson, run_results.reportPathHtml
             FROM runs
             LEFT JOIN run_results ON run_results.runId = runs.id
             WHERE runs.projectId = ?
             ORDER BY runs.startedAt DESC
             LIMIT ?`
          )
        : this.db.prepare(
            `SELECT runs.*, run_results.totalsJson, run_results.reportPathJson, run_results.reportPathHtml
             FROM runs
             LEFT JOIN run_results ON run_results.runId = runs.id
             ORDER BY runs.startedAt DESC
             LIMIT ?`
          );

      const rows = projectId ? stmt.all(projectId, limit) : stmt.all(limit);
      return rows.map((row: any) => ({
        run: this.mapRun(row),
        totals: row.totalsJson ? JSON.parse(String(row.totalsJson)) : undefined,
        reportPathJson: row.reportPathJson ? String(row.reportPathJson) : undefined,
        reportPathHtml: row.reportPathHtml ? String(row.reportPathHtml) : undefined
      }));
    } catch (error) {
      throw new DbError('Failed to list runs', error as Error);
    }
  }

  getRunInfo(runId: string): {
    run: TestRun;
    totals?: TestTotals;
    suites?: TestSuiteResult[];
    failures?: TestFailure[];
    reportPathJson?: string;
    reportPathHtml?: string;
  } | null {
    try {
      const stmt = this.db.prepare(
        `SELECT runs.*, run_results.totalsJson, run_results.suitesJson, run_results.failuresJson,
                run_results.reportPathJson, run_results.reportPathHtml
         FROM runs
         LEFT JOIN run_results ON run_results.runId = runs.id
         WHERE runs.id = ?`
      );
      const row = stmt.get(runId);
      if (!row) return null;
      return {
        run: this.mapRun(row),
        totals: row.totalsJson ? JSON.parse(String(row.totalsJson)) : undefined,
        suites: row.suitesJson ? JSON.parse(String(row.suitesJson)) : undefined,
        failures: row.failuresJson ? JSON.parse(String(row.failuresJson)) : undefined,
        reportPathJson: row.reportPathJson ? String(row.reportPathJson) : undefined,
        reportPathHtml: row.reportPathHtml ? String(row.reportPathHtml) : undefined
      };
    } catch (error) {
      throw new DbError('Failed to load run info', error as Error);
    }
  }

  private mapProject(row: Record<string, unknown>): Project {
    return {
      id: String(row.id),
      name: String(row.name),
      path: String(row.path),
      source: row.source as 'local' | 'git',
      createdAt: String(row.createdAt),
      languages: JSON.parse(String(row.languages ?? '[]')),
      frameworks: JSON.parse(String(row.frameworks ?? '[]')),
      tags: JSON.parse(String(row.tags ?? '[]')),
      packageManager: row.packageManager ? String(row.packageManager) : undefined,
      suggestedRunner: row.suggestedRunner ? String(row.suggestedRunner) : undefined,
      suggestedCommand: row.suggestedCommand ? String(row.suggestedCommand) : undefined
    };
  }

  private mapRun(row: Record<string, unknown>): TestRun {
    return {
      id: String(row.id),
      projectId: String(row.projectId),
      startedAt: String(row.startedAt),
      durationMs: Number(row.durationMs),
      status: row.status as TestRun['status'],
      stdout: String(row.stdout ?? ''),
      stderr: String(row.stderr ?? '')
    };
  }
}
