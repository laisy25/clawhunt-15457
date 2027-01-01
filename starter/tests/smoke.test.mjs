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
for (const weapon of ['pulse', 'scatter', 'rail']) {
    assert.ok(new RegExp(`id\\s*:\\s*['"]${weapon}['"]`).test(config), `config missing weapon ${weapon}`);
}
for (const type of ['grunt', 'spitter', 'charger', 'bomber', 'boss']) {
    assert.ok(new RegExp(`\\b${type}\\s*:`).test(config), `config missing enemy ${type}`);
    assert.ok(new RegExp(`['"]${type}['"]`).test(config), `config missing wave/enemy type ${type}`);
}
assert.ok(/name\s*:\s*['"]OVERSEER['"]/.test(config));

const world = read('assets/scripts/sim/world.ts');
assert.ok(/export\s+class\s+World\b/.test(world), 'world.ts must export the World class');
assert.ok(/tickOnce\s*\(/.test(world), 'World must expose tickOnce');
assert.ok(/injectEnemyBullet\s*\(/.test(world), 'World must expose the injectEnemyBullet fixture helper');
const gameRoot = read('assets/scripts/GameRoot.ts');
assert.ok(/@ccclass\s*\(\s*['"]GameRoot['"]\s*\)/.test(gameRoot), 'GameRoot must be the Cocos component');
assert.ok(/class\s+GameRoot\b/.test(gameRoot), 'GameRoot class must exist');

const manifest = JSON.parse(read('assets/art/manifest.json'));
assert.equal(manifest.license, 'CC0-1.0');
assert.ok(manifest.files.length >= 22, 'sprite manifest should list PNG and SVG files');

console.log('starter smoke OK:', manifest.files.length, 'sprites; GameRoot UUID', scriptMeta.uuid);
