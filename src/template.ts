export type Segment =
  | { kind: 'text'; value: string }
  | { kind: 'var'; name: string; fallback: string | null };

const NAME_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

export class TemplateError extends Error {
  readonly offset: number;

  constructor(message: string, offset: number) {
    super(message);
    this.name = 'TemplateError';
    this.offset = offset;
  }
}

export function parseTemplate(input: string): Segment[] {
  const segments: Segment[] = [];
  let buffer = '';
  let index = 0;

  const flush = (): void => {
    if (buffer.length > 0) {
      segments.push({ kind: 'text', value: buffer });
      buffer = '';
    }
  };

  while (index < input.length) {
    const char = input[index];
    if (char !== '$') {
      buffer += char;
      index += 1;
      continue;
    }
    const next = input[index + 1];
    if (next === '$') {
      buffer += '$';
      index += 2;
      continue;
    }
    if (next !== '{') {
      buffer += char;
      index += 1;
      continue;
    }
    const close = input.indexOf('}', index + 2);
    if (close === -1) {
      throw new TemplateError('unterminated placeholder', index);
    }
    const body = input.slice(index + 2, close);
    const split = body.indexOf(':-');
    const name = split === -1 ? body : body.slice(0, split);
    const fallback = split === -1 ? null : body.slice(split + 2);
    if (!NAME_RE.test(name)) {
      throw new TemplateError('invalid variable name: ' + name, index);
    }
    flush();
    segments.push({ kind: 'var', name, fallback });
    index = close + 1;
  }

  flush();
  return segments;
}
