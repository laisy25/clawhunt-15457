import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');

test('STARTER-01 · starter project structure, scene binding and sprite manifest smoke check passes', () => {
    const output = execFileSync(
        process.execPath,
        [path.join(root, 'starter', 'tests', 'smoke.test.mjs')],
        { encoding: 'utf8' },
    );
    assert.match(output, /starter smoke OK/);
    assert.match(output, /22 sprites/);
});

test('STARTER-02 · starter intentionally ships stubs and no reference test hook', () => {
    const world = execFileSync(
        process.execPath,
        ['-e', "const fs=require('fs'); process.stdout.write(fs.readFileSync('starter/assets/scripts/sim/world.ts','utf8'))"],
        { cwd: root, encoding: 'utf8' },
    );
    assert.match(world, /TODO: implement World\.start/);
    const gameRoot = execFileSync(
        process.execPath,
        ['-e', "const fs=require('fs'); process.stdout.write(fs.readFileSync('starter/assets/scripts/GameRoot.ts','utf8'))"],
        { cwd: root, encoding: 'utf8' },
    );
    assert.match(gameRoot, /STARTER/);
    assert.ok(!gameRoot.includes('runReplay'));
});
