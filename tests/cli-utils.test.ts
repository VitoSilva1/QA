import path from 'path';
import { parseKeyValuePairs, parseTags, resolveOutputDir } from '../src/cli/utils';

describe('CLI utils', () => {
  test('parseKeyValuePairs builds env map', () => {
    const env = parseKeyValuePairs(['FOO=bar', 'HELLO=world=ok']);
    expect(env).toEqual({ FOO: 'bar', HELLO: 'world=ok' });
  });

  test('parseKeyValuePairs throws on invalid input', () => {
    expect(() => parseKeyValuePairs(['INVALID'])).toThrow('Invalid env format');
  });

  test('parseTags returns array', () => {
    const tags = parseTags('backend, frontend');
    expect(tags).toEqual(['backend', 'frontend']);
  });

  test('resolveOutputDir makes absolute path', () => {
    const resolved = resolveOutputDir('./reports');
    expect(resolved).toBe(path.resolve(process.cwd(), './reports'));
  });
});
