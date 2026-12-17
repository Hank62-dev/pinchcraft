import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { expect, it } from 'vitest';

const LAYERS = ['app', 'pages', 'widgets', 'features', 'entities', 'shared'];
const SRC = join(import.meta.dirname, '..');

/** Giữ quy tắc Feature-Sliced Design: phụ thuộc một chiều, đi qua index.ts của slice. */
it('không import ngược tầng, chéo slice hay xuyên public API', () => {
  const problems: string[] = [];
  for (const entry of readdirSync(SRC, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(entry)) continue;
    const [layer = '', slice] = relative(SRC, join(SRC, entry)).split(sep);
    if (!LAYERS.includes(layer)) continue;
    for (const [, target = ''] of readFileSync(join(SRC, entry), 'utf8').matchAll(/from '@\/([^']+)'/g)) {
      const [toLayer = '', , ...deep] = target.split('/');
      const down = LAYERS.indexOf(toLayer) - LAYERS.indexOf(layer);
      const sameShared = layer === 'shared' && toLayer === 'shared';
      if (down < 0 || (down === 0 && !sameShared) || deep.length) problems.push(`${layer}/${slice}: ${entry} -> ${target}`);
    }
  }
  expect(problems).toEqual([]);
});
