"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const detectors_1 = require("../src/infrastructure/detectors");
async function createTempProject(files) {
    const dir = await fs_1.default.promises.mkdtemp(path_1.default.join(os_1.default.tmpdir(), 'qa-engine-'));
    for (const [name, content] of Object.entries(files)) {
        const filePath = path_1.default.join(dir, name);
        await fs_1.default.promises.writeFile(filePath, content, 'utf-8');
    }
    return dir;
}
describe('Project detection', () => {
    test('detects python pytest', async () => {
        const projectPath = await createTempProject({
            'pyproject.toml': '[tool.pytest.ini_options]\n'
        });
        const detection = await (0, detectors_1.detectProject)(projectPath);
        expect(detection.languages).toContain('python');
        expect(detection.frameworks).toContain('pytest');
    });
    test('detects JS with jest', async () => {
        const projectPath = await createTempProject({
            'package.json': '{"name":"demo"}',
            'jest.config.js': 'module.exports = {}'
        });
        const detection = await (0, detectors_1.detectProject)(projectPath);
        expect(detection.languages).toContain('javascript');
        expect(detection.frameworks).toContain('jest');
    });
});
