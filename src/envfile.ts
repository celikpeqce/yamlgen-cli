export type EnvMap = Record<string, string>;

const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

function unquote(value: string): string {
  if (value.length >= 2) {
    const first = value[0];
    const last = value[value.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return value.slice(1, -1);
    }
  }
  return value;
}

export function parseEnvFile(source: string): EnvMap {
  const result: EnvMap = {};
  const lines = source.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trim();
    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }
    const entry = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
    const eq = entry.indexOf('=');
    if (eq <= 0) {
      throw new Error('line ' + (i + 1) + ': expected KEY=VALUE');
    }
    const key = entry.slice(0, eq).trim();
    if (!KEY_RE.test(key)) {
      throw new Error('line ' + (i + 1) + ': invalid key ' + key);
    }
    result[key] = unquote(entry.slice(eq + 1).trim());
  }

  return result;
}
