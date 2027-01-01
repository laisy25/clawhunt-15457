import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');

function read(relative) {
    return fs.readFileSync(path.join(root, relative), 'utf8');
}

test('STARTER-01 · starter project structure, scene binding and sprite manifest smoke check passes', () => {
    const output = execFileSync(
        process.execPath,
        [path.join(root, 'starter', 'tests', 'smoke.test.mjs')],
        { encoding: 'utf8' },
    );
    assert.match(output, /starter smoke OK/);
    assert.match(output, /22 sprites/);
});

test('STARTER-02 · starter keeps the required public sim API and Cocos component binding after implementation', () => {
    const world = read('starter/assets/scripts/sim/world.ts');
    assert.match(world, /export class World/);
    assert.match(world, /tickOnce\(/);
    assert.match(world, /snapshot\(/);
    assert.match(world, /injectEnemyBullet\(/);
    const gameRoot = read('starter/assets/scripts/GameRoot.ts');
    assert.match(gameRoot, /@ccclass\('GameRoot'\)/);
    assert.match(gameRoot, /class GameRoot/);
    const index = read('starter/assets/scripts/sim/index.ts');
    assert.match(index, /World/);
});
