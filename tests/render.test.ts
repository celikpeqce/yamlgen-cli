import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTemplate, TemplateError } from '../src/template.ts';
import { renderTemplate } from '../src/render.ts';
import { parseEnvFile } from '../src/envfile.ts';

test('text and placeholders are split apart', () => {
  const segments = parseTemplate('host: ${SSH_HOST} port ${SSH_PORT:-22}');
  assert.equal(segments.length, 4);
  assert.deepEqual(segments[1], { kind: 'var', name: 'SSH_HOST', fallback: null });
  assert.deepEqual(segments[3], { kind: 'var', name: 'SSH_PORT', fallback: '22' });
});

test('environment values replace placeholders', () => {
  const result = renderTemplate('user: ${SSH_USER}', { SSH_USER: 'deploy' }, { strict: true });
  assert.equal(result.text, 'user: deploy');
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.used, ['SSH_USER']);
});

test('fallbacks cover absent variables', () => {
  const result = renderTemplate('port: ${SSH_PORT:-22}', {}, { strict: true });
  assert.equal(result.text, 'port: 22');
  assert.deepEqual(result.missing, []);
});

test('empty values fall through to the fallback', () => {
  const result = renderTemplate('port: ${SSH_PORT:-22}', { SSH_PORT: '' }, { strict: false });
  assert.equal(result.text, 'port: 22');
});

test('strict mode drops unresolved placeholders', () => {
  const result = renderTemplate('host: ${SSH_HOST}', {}, { strict: true });
  assert.equal(result.text, 'host: ');
  assert.deepEqual(result.missing, ['SSH_HOST']);
});

test('lenient mode keeps unresolved placeholders', () => {
  const result = renderTemplate('host: ${SSH_HOST}', {}, { strict: false });
  assert.equal(result.text, 'host: ${SSH_HOST}');
  assert.deepEqual(result.missing, ['SSH_HOST']);
});

test('duplicate missing names are reported once', () => {
  const result = renderTemplate('${A} ${A}', {}, { strict: false });
  assert.deepEqual(result.missing, ['A']);
});

test('syntax errors carry an offset', () => {
  assert.throws(() => parseTemplate('a ${B'), (error: unknown) => {
    assert.ok(error instanceof TemplateError);
    assert.equal(error.offset, 2);
    return true;
  });
});

test('env files accept export, comments and quotes', () => {
  const parsed = parseEnvFile('# ssh defaults\nexport SSH_HOST=bastion\nSSH_PORT="2222"\nSSH_USER=deploy\n');
  assert.deepEqual(parsed, { SSH_HOST: 'bastion', SSH_PORT: '2222', SSH_USER: 'deploy' });
});

test('env files reject malformed lines', () => {
  assert.throws(() => parseEnvFile('SSH_HOST bastion'), /expected KEY=VALUE/);
});
