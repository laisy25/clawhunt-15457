import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(rel) {
    return fs.readFileSync(path.join(root, rel), 'utf8');
}

function exists(rel) {
    return fs.existsSync(path.join(root, rel));
}

function compressedUuid(uuid) {
    const hex = uuid.replace(/-/g, '');
    const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let out = hex.slice(0, 5);
    for (let i = 5; i < 32; i += 3) {
        const value = parseInt(hex.slice(i, i + 3), 16);
        out += keys[value >> 6] + keys[value & 63];
    }
    return out;
}

assert.equal(JSON.parse(read('package.json')).creator.version, '3.8.8');
for (const file of [
    'assets/scenes/Main.scene',
    'assets/scripts/GameRoot.ts',
    'assets/scripts/sim/config.ts',
    'assets/scripts/sim/types.ts',
    'assets/scripts/sim/world.ts',
    'assets/art/manifest.json',
    'README.md',
]) {
    assert.ok(exists(file), `missing ${file}`);
}

const scriptMeta = JSON.parse(read('assets/scripts/GameRoot.ts.meta'));
const scene = read('assets/scenes/Main.scene');
assert.ok(scene.includes(compressedUuid(scriptMeta.uuid)), 'Main.scene must attach the GameRoot script');

const config = read('assets/scripts/sim/config.ts');
for (const weapon of ["id: 'pulse'", "id: 'scatter'", "id: 'rail'"]) {
    assert.ok(config.includes(weapon), `config missing ${weapon}`);
}
for (const type of ['grunt', 'spitter', 'charger', 'bomber', 'boss']) {
    assert.ok(config.includes(`${type}:`), `config missing enemy ${type}`);
}
assert.ok(/name:\s*'OVERSEER'/.test(config));
for (const type of ['grunt', 'spitter', 'charger', 'bomber', 'boss']) {
    assert.ok(config.includes(`'${type}'`), `config missing wave/enemy type ${type}`);
}

const world = read('assets/scripts/sim/world.ts');
assert.ok(world.includes('export class World'), 'world.ts must export the World class');
assert.ok(world.includes('tickOnce('), 'World must expose tickOnce');
assert.ok(world.includes('injectEnemyBullet('), 'World must expose the injectEnemyBullet fixture helper');
const gameRoot = read('assets/scripts/GameRoot.ts');
assert.ok(gameRoot.includes("@ccclass('GameRoot')"), 'GameRoot must be the Cocos component');
assert.ok(gameRoot.includes('class GameRoot'), 'GameRoot class must exist');
const simIndex = read('assets/scripts/sim/index.ts');
assert.ok(simIndex.includes('World'), 'sim/index.ts must export World');

const manifest = JSON.parse(read('assets/art/manifest.json'));
assert.equal(manifest.license, 'CC0-1.0');
assert.ok(manifest.files.length >= 22, 'sprite manifest should list PNG and SVG files');

console.log('starter smoke OK:', manifest.files.length, 'sprites; GameRoot UUID', scriptMeta.uuid);
