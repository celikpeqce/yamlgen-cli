import { parseTemplate } from './template.ts';
import type { Segment } from './template.ts';

export type RenderOptions = { strict: boolean };

export type RenderResult = {
  text: string;
  missing: string[];
  used: string[];
};

export function renderSegments(
  segments: Segment[],
  env: Record<string, string | undefined>,
  options: RenderOptions,
): RenderResult {
  const missing: string[] = [];
  const used = new Set<string>();
  const keepPlaceholder = !options.strict;
  let text = '';

  for (const segment of segments) {
    if (segment.kind === 'text') {
      text += segment.value;
      continue;
    }
    const value = env[segment.name];
    if (value !== undefined && value !== '') {
      used.add(segment.name);
      text += value;
      continue;
    }
    if (segment.fallback !== null) {
      text += segment.fallback;
      continue;
    }
    if (!missing.includes(segment.name)) {
      missing.push(segment.name);
    }
    text += keepPlaceholder ? '${' + segment.name + '}' : '';
  }

  return { text, missing, used: [...used].sort() };
}

export function renderTemplate(
  source: string,
  env: Record<string, string | undefined>,
  options: RenderOptions,
): RenderResult {
  return renderSegments(parseTemplate(source), env, options);
}
