import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTemplate, TemplateError } from '../src/template.ts';

test('double dollar collapses to one literal dollar', () => {
  assert.deepEqual(parseTemplate('cost: $$5'), [{ kind: 'text', value: 'cost: $5' }]);
});

test('stray dollar without a brace stays literal', () => {
  assert.deepEqual(parseTemplate('a $ b'), [{ kind: 'text', value: 'a $ b' }]);
});

test('unterminated placeholder reports an offset', () => {
  assert.throws(() => parseTemplate('x ${PORT'), (error: unknown) => {
    assert.ok(error instanceof TemplateError);
    assert.equal(error.offset, 2);
    return true;
  });
});

test('invalid names are rejected', () => {
  assert.throws(() => parseTemplate('${9PORT}'), TemplateError);
});
