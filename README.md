# QA Engine Core (Backend)

Motor backend reusable para registrar proyectos, detectar stack, ejecutar tests y normalizar resultados. Sin UI.

## Arquitectura
- Clean Architecture / Hexagonal
- Application: casos de uso (registro, ejecucion)
- Domain: entidades y modelos
- Infrastructure: DB, deteccion, runners, parsers, reporting
- Shared: utilidades y errores

## Ejemplo de uso

```ts
import {
  SqliteRepository,
  GitClient,
  ReportGenerator,
  ProjectService,
  TestExecutionService
} from './src';

const repo = new SqliteRepository();
const git = new GitClient();
const reportGenerator = new ReportGenerator();

const projects = new ProjectService(repo, git);
const executor = new TestExecutionService(repo, reportGenerator);

async function run() {
  const local = await projects.registerProjectFromPath('/path/to/project');
  const fromGit = await projects.registerProjectFromGit('https://github.com/org/repo.git', 'main');

  const result = await executor.runTests(local.id, { timeoutMs: 10 * 60 * 1000 });
  console.log(result.totals);
}

run();
```

## CLI

Construida sobre el core backend (sin duplicar logica).

### Ejemplos

```bash
qa-engine register .
qa-engine run .
qa-engine run . --json
qa-engine history
```

### Comandos

```bash
qa-engine register ./path/to/project --name demo --tags backend,frontend
qa-engine register-git https://github.com/org/repo.git --branch main
qa-engine run <project-id | path> --runner jest --timeout 300 --output ./reports
qa-engine history --last 5
qa-engine run-info <run-id>
```

## TODOs
- Parser dedicado para unittest sin JUnit
- Mejor heuristica de deteccion de frameworks
- Multiples reportes por run
