import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listenStatic } from './static-server.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.resolve(root, process.argv[2] || 'reference/build/web-mobile');
const port = Number(process.argv[3] || 8080);

const handle = await listenStatic(dir, port);
console.log(`Serving ${dir}`);
console.log(`Open ${handle.url}/ in Chrome (1280x720). Ctrl+C to stop.`);
