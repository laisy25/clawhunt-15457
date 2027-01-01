import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2] === 'starter' ? 'starter' : 'reference';
const entry = path.join(root, target, 'assets', 'scripts', 'sim', 'index.ts');
const outdir = path.join(root, 'tests', '.build');
const outfile = path.join(outdir, 'sim.mjs');

fs.mkdirSync(outdir, { recursive: true });

await build({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2020',
  outfile,
  logLevel: 'info',
});

fs.writeFileSync(
  path.join(outdir, 'target.json'),
  JSON.stringify({ target, entry }, null, 2) + '\n',
);
console.log(`sim bundle (${target}): ${path.relative(root, outfile)}`);
