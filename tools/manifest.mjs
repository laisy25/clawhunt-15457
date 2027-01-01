import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const excludedDirs = new Set([
    '.git',
    'node_modules',
    'tests/.build',
    'evidence/tmp',
    'reference/library',
    'reference/temp',
    'reference/local',
    'reference/profiles',
    'starter/library',
    'starter/temp',
    'starter/local',
    'starter/profiles',
    'starter/build',
]);
const excludedFiles = new Set(['MANIFEST.sha256']);
const rows = [];

function excluded(rel) {
    const normalized = rel.split(path.sep).join('/');
    if (excludedFiles.has(normalized)) {
        return true;
    }
    for (const dir of excludedDirs) {
        if (normalized === dir || normalized.startsWith(dir + '/')) {
            return true;
        }
    }
    return false;
}

function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const absolute = path.join(dir, entry.name);
        const rel = path.relative(root, absolute);
        if (excluded(rel)) {
            continue;
        }
        if (entry.isDirectory()) {
            walk(absolute);
        } else if (entry.isFile()) {
            const hash = crypto.createHash('sha256').update(fs.readFileSync(absolute)).digest('hex');
            rows.push(`${hash}  ${rel.split(path.sep).join('/')}`);
        }
    }
}

walk(root);
rows.sort((a, b) => a.slice(66).localeCompare(b.slice(66)));
fs.writeFileSync(path.join(root, 'MANIFEST.sha256'), rows.join('\n') + '\n');
console.log(`MANIFEST.sha256: ${rows.length} files`);
