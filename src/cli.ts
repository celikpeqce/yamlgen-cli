#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseEnvFile } from './envfile.ts';
import { renderTemplate } from './render.ts';
import type { RenderResult } from './render.ts';
import { TemplateError } from './template.ts';

type CliOptions = {
  file: string | null;
  strict: boolean;
  envFile: string | null;
  out: string | null;
  help: boolean;
};

const USAGE = [
  'usage: yamlgen <template> [--strict] [--env-file <path>] [--out <path>]',
  '',
  '  --strict         exit 1 when a variable has no value and no fallback',
  '  --env-file <p>   load KEY=VALUE pairs below the process environment',
  '  --out <p>        write rendered text to a file instead of stdout',
  '  -h, --help       print this message',
].join('\n');

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { file: null, strict: false, envFile: null, out: null, help: false };
  let index = 0;

  while (index < argv.length) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
      index += 1;
    } else if (arg === '--strict') {
      options.strict = true;
      index += 1;
    } else if (arg === '--env-file' || arg === '--out') {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error(arg + ' needs a value');
      }
      if (arg === '--env-file') {
        options.envFile = value;
      } else {
        options.out = value;
      }
      index += 2;
    } else if (arg.startsWith('--env-file=')) {
      options.envFile = arg.slice('--env-file='.length);
      index += 1;
    } else if (arg.startsWith('--out=')) {
      options.out = arg.slice('--out='.length);
      index += 1;
    } else if (arg.startsWith('-')) {
      throw new Error('unknown flag: ' + arg);
    } else if (options.file === null) {
      options.file = arg;
      index += 1;
    } else {
      throw new Error('unexpected argument: ' + arg);
    }
  }

  return options;
}

export function run(argv: string[], env: Record<string, string | undefined>): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    process.stderr.write((error as Error).message + '\n');
    return 2;
  }

  if (options.help) {
    process.stdout.write(USAGE + '\n');
    return 0;
  }
  if (options.file === null) {
    process.stderr.write('missing template path\n');
    return 2;
  }

  let merged: Record<string, string | undefined> = { ...env };
  if (options.envFile !== null) {
    try {
      const fromFile = parseEnvFile(readFileSync(options.envFile, 'utf8'));
      merged = { ...fromFile, ...env };
    } catch (error) {
      process.stderr.write('env file: ' + (error as Error).message + '\n');
      return 2;
    }
  }

  let source: string;
  try {
    source = readFileSync(options.file, 'utf8');
  } catch {
    process.stderr.write('cannot read ' + options.file + '\n');
    return 2;
  }

  let result: RenderResult;
  try {
    result = renderTemplate(source, merged, { strict: options.strict });
  } catch (error) {
    if (error instanceof TemplateError) {
      process.stderr.write(options.file + ': ' + error.message + ' at offset ' + error.offset + '\n');
      return 2;
    }
    throw error;
  }

  if (result.missing.length > 0) {
    const names = result.missing.join(', ');
    if (options.strict) {
      process.stderr.write('missing variables: ' + names + '\n');
      return 1;
    }
    process.stderr.write('warning: unresolved ' + names + '\n');
  }

  if (options.out !== null) {
    writeFileSync(options.out, result.text);
  } else {
    process.stdout.write(result.text);
  }
  return 0;
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = run(process.argv.slice(2), process.env);
}
