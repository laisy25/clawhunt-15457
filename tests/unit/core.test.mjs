import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    ARENA,
    BOMBER,
    BOSS,
    CHARGER,
    DEFAULT_SEED,
    FIXED_DT,
    PLAYER,
    SPITTER,
    TICKS,
    WEAPONS,
    World,
} from '../.build/sim.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const buildTarget = JSON.parse(fs.readFileSync(path.join(root, 'tests', '.build', 'target.json'), 'utf8')).target;
const isReferenceTarget = buildTarget === 'reference';
const referenceOnlySkip = isReferenceTarget ? false : 'reference-only fixed fixture / prebuilt-artifact check';

function sandbox(seed = DEFAULT_SEED) {
    const world = new World({ seed, wavesEnabled: false, spawnEnabled: false });
    world.start(seed);
    return world;
}

function tickN(world, count, input = {}) {
    for (let i = 0; i < count; i += 1) {
        world.tickOnce(input);
    }
}

function enemyBullet(world, x, y, damage = 10) {
    world.bullets.push({
        id: world.nextId++,
        owner: 'enemy',
        x,
        y,
        vx: 0,
        vy: 0,
        damage,
        radius: 6,
        lifeTicks: 60,
        pierce: 0,
        hitIds: [],
        dead: false,
    });
}

function readFixture(name) {
    return JSON.parse(fs.readFileSync(path.join(root, 'tests', 'fixtures', name), 'utf8'));
}

function runRecorded(world, replay) {
    world.start(replay.seed);
    for (let i = 0; i < replay.inputs.length && world.phase === 'playing'; i += 1) {
        world.tickOnce(replay.inputs[i]);
    }
    return world.result();
}

test('MOVE-01 · 60 ticks of moveX=+1 travels exactly 240 px', () => {
    const world = sandbox();
    tickN(world, 60, { moveX: 1 });
    assert.equal(world.tick, 60);
    assert.equal(world.player.x, 240);
    assert.equal(world.player.y, PLAYER.spawnY);
});

test('MOVE-02 · diagonal movement is normalised (240 px total in 60 ticks)', () => {
    const world = sandbox();
    tickN(world, 60, { moveX: 1, moveY: 1 });
    const dx = world.player.x;
    const dy = world.player.y - PLAYER.spawnY;
    assert.ok(Math.abs(Math.hypot(dx, dy) - 240) < 1e-9);
    assert.ok(Math.abs(dx - 240 / Math.sqrt(2)) < 1e-9);
});

test('MOVE-03 · arena boundary clamps the player circle', () => {
    const world = sandbox();
    tickN(world, 400, { moveX: 1 });
    assert.equal(world.player.x, ARENA.halfW - PLAYER.radius);
    tickN(world, 400, { moveY: -1 });
    assert.equal(world.player.y, -ARENA.halfH + PLAYER.radius);
});

test('DASH-01 · dash covers 180 px in 9 ticks and starts a 12-tick invulnerability window', () => {
    const world = sandbox();
    const startY = world.player.y;
    for (let i = 0; i < PLAYER.dashTicks; i += 1) {
        world.tickOnce({ dash: true, aimX: 0, aimY: 100 });
    }
    assert.ok(Math.abs(world.player.y - (startY + PLAYER.dashDistance)) < 1e-9);
    assert.equal(world.player.dashTicksRemaining, 0);
    assert.equal(world.player.invuln, PLAYER.dashInvulnTicks - (PLAYER.dashTicks - 1));
    assert.equal(world.stats.dashes, 1);
});

test('DASH-02 · dash i-frames absorb a direct bullet; after the window the same bullet hurts', () => {
    const world = sandbox();
    world.tickOnce({ dash: true, aimX: 0, aimY: 100 });
    enemyBullet(world, world.player.x, world.player.y, 10);
    world.tickOnce({});
    assert.equal(world.player.hp, 100);
    while (world.player.invuln > 0) {
        world.tickOnce({});
    }
    enemyBullet(world, world.player.x, world.player.y, 10);
    world.tickOnce({});
    assert.equal(world.player.hp, 90);
});

test('DASH-03 · dash cannot be reused until the 48-tick cooldown elapses', () => {
    const world = sandbox();
    world.tickOnce({ dash: true, aimX: 0, aimY: 100 });
    let secondDashTick = null;
    for (let i = 2; i <= 70; i += 1) {
        world.tickOnce({ dash: true, aimX: 0, aimY: 100 });
        if (world.stats.dashes === 2) {
            secondDashTick = i;
            break;
        }
    }
    assert.equal(secondDashTick, 49);
});

test('FIRE-01 · pulse consumes a round per 7 ticks and a full magazine is 12 rounds', () => {
    const world = sandbox();
    world.tickOnce({ fire: true, aimX: 0, aimY: 100 });
    assert.equal(world.player.ammo[0], 11);
    assert.equal(world.player.fireCd, 7);
    assert.equal(world.bullets.filter((b) => b.owner === 'player').length, 1);
    tickN(world, 6, { fire: true, aimX: 0, aimY: 100 });
    assert.equal(world.player.ammo[0], 11);
    world.tickOnce({ fire: true, aimX: 0, aimY: 100 });
    assert.equal(world.player.ammo[0], 10);
});

test('WEAPON-01 · 1/2/3 switch weapons; scatter fires 6 pellets, rail pierces up to 3', () => {
    const scatterWorld = sandbox();
    scatterWorld.tickOnce({ weapon: 1 });
    scatterWorld.tickOnce({ fire: true, aimX: 0, aimY: 100 });
    const pellets = scatterWorld.bullets.filter((b) => b.owner === 'player');
    assert.equal(pellets.length, 6);
    for (const pellet of pellets) {
        assert.equal(pellet.damage, 5);
    }

    const railWorld = sandbox();
    railWorld.tickOnce({ weapon: 2 });
    assert.equal(railWorld.player.weapon, 2);
    for (let i = 0; i < 4; i += 1) {
        railWorld.spawnEnemy('grunt', 0, -100 + i * 50);
    }
    railWorld.tickOnce({ fire: true, aimX: 0, aimY: 100 });
    for (let i = 0; i < 45; i += 1) {
        railWorld.tickOnce({ aimX: 0, aimY: 100 });
    }
    assert.equal(railWorld.stats.kills, 3);
    assert.equal(railWorld.score, 300);
    assert.equal(railWorld.enemies.length, 1);
});

test('RELOAD-01 · 66 ticks after the empty shot the pulse magazine is full again', () => {
    const world = sandbox();
    let shots = 0;
    let guard = 0;
    while (shots < WEAPONS[0].magazine && guard < 500) {
        const before = world.player.ammo[0];
        world.tickOnce({ fire: true, aimX: 0, aimY: 100 });
        if (world.player.ammo[0] < before) {
            shots += 1;
        }
        guard += 1;
    }
    assert.equal(shots, WEAPONS[0].magazine);
    assert.equal(world.player.ammo[0], 0);
    assert.equal(world.player.reloadTicksRemaining, WEAPONS[0].reloadTicks);
    tickN(world, WEAPONS[0].reloadTicks - 1, {});
    assert.equal(world.player.ammo[0], 0);
    assert.equal(world.player.reloadTicksRemaining, 1);
    world.tickOnce({});
    assert.equal(world.player.ammo[0], WEAPONS[0].magazine);
    assert.equal(world.player.reloadTicksRemaining, 0);
});

test('RELOAD-02 · R starts a manual reload and the exact reload tick refills', () => {
    const world = sandbox();
    world.tickOnce({ fire: true, aimX: 0, aimY: 100 });
    world.tickOnce({ reload: true, aimX: 0, aimY: 100 });
    assert.equal(world.player.reloadTicksRemaining, WEAPONS[0].reloadTicks);
    tickN(world, WEAPONS[0].reloadTicks - 1, {});
    assert.equal(world.player.reloadTicksRemaining, 1);
    world.tickOnce({});
    assert.equal(world.player.ammo[0], WEAPONS[0].magazine);
});

test('ENEMY-01 · grunt closes distance and deals contact damage with invulnerability spacing', () => {
    const world = sandbox();
    world.spawnEnemy('grunt', 0, -120);
    tickN(world, 200, {});
    assert.ok(world.player.hp < 100);
    assert.ok(world.stats.damageTaken >= 12);
    assert.ok(world.player.hp >= 0);
});

test('ENEMY-02 · spitter telegraphs and fires a visible projectile', () => {
    const world = sandbox();
    world.spawnEnemy('spitter', 0, 100);
    let sawTelegraph = false;
    let sawBullet = false;
    for (let i = 0; i < 240; i += 1) {
        world.tickOnce({});
        const spitter = world.enemies.find((e) => e.type === 'spitter');
        if (spitter && spitter.fireTimer > 0 && spitter.fireTimer <= SPITTER.telegraphTicks) {
            sawTelegraph = true;
        }
        if (world.bullets.some((b) => b.owner === 'enemy')) {
            sawBullet = true;
        }
        if (sawTelegraph && sawBullet) {
            break;
        }
    }
    assert.ok(sawTelegraph);
    assert.ok(sawBullet);
});

test('ENEMY-03 · charger enters telegraph, then charge, then cooldown', () => {
    const world = sandbox();
    const charger = world.spawnEnemy('charger', 0, 20);
    assert.equal(charger.chargeState, 'approach');
    let sawTelegraph = false;
    let sawCharge = false;
    let sawRecover = false;
    for (let i = 0; i < 90; i += 1) {
        world.tickOnce({});
        if (charger.chargeState === 'telegraph') {
            sawTelegraph = true;
        }
        if (charger.chargeState === 'charge') {
            sawCharge = true;
        }
        if (charger.chargeState === 'recover') {
            sawRecover = true;
            break;
        }
    }
    assert.ok(sawTelegraph);
    assert.ok(sawCharge);
    assert.ok(sawRecover);
    assert.ok(charger.chargeCd > 0);
});

test('ENEMY-04 · bomber fuse explodes for 22 damage after 33 fuse ticks', () => {
    const world = sandbox();
    const bomber = world.spawnEnemy('bomber', 0, -150);
    world.tickOnce({});
    assert.equal(bomber.fusing, true);
    assert.equal(bomber.fuseTicks, BOMBER.fuseTicks);
    assert.equal(world.player.hp, 100);
    tickN(world, BOMBER.fuseTicks - 1, {});
    assert.equal(world.player.hp, 100);
    world.tickOnce({});
    assert.equal(world.player.hp, 100 - BOMBER.blastDamage);
    assert.equal(world.enemies.length, 0);
});

test('WAVE-01 · clearing wave 1 heals 15, refills ammunition and starts a 150-tick intermission', () => {
    const world = new World({ seed: DEFAULT_SEED });
    world.start(DEFAULT_SEED);
    tickN(world, 97, {});
    assert.equal(world.wave, 1);
    assert.equal(world.spawnIndex, 5);
    world.setPlayer({ hp: 50 });
    world.clearEnemies();
    world.tickOnce({});
    assert.equal(world.waveState, 'intermission');
    assert.equal(world.player.hp, 65);
    assert.deepEqual(world.player.ammo, WEAPONS.map((w) => w.magazine));
    assert.equal(world.intermissionTicks, TICKS.intermission);
    tickN(world, TICKS.intermission, {});
    assert.equal(world.wave, 2);
});

test('BOSS-01 · 66% / 33% thresholds switch phase on the following simulation tick', () => {
    const world = sandbox();
    const boss = world.spawnEnemy('boss');
    assert.equal(boss.phase, 1);
    world.setBossHp(600);
    world.tickOnce({});
    assert.equal(boss.phase, 1);
    world.setBossHp(594);
    assert.equal(boss.phase, 1);
    world.tickOnce({});
    assert.equal(boss.phase, 2);
    world.setBossHp(297);
    world.tickOnce({});
    assert.equal(boss.phase, 3);
});

test('BOSS-02 · killing the boss ends the run with victory and boss score', () => {
    const world = sandbox();
    world.spawnEnemy('boss');
    world.setBossHp(0);
    world.tickOnce({});
    assert.equal(world.phase, 'victory');
    assert.equal(world.score, 2000);
    const result = world.result();
    assert.equal(result.result, 'victory');
    assert.equal(result.tick, world.tick);
});

test('DEFEAT-01 · HP 0 resolves as defeat; pause freezes ticks; restart resets the run', () => {
    const world = sandbox();
    world.setPlayer({ hp: 0 });
    world.tickOnce({});
    assert.equal(world.phase, 'defeat');

    const paused = sandbox();
    tickN(paused, 10, {});
    paused.pause();
    tickN(paused, 5, {});
    assert.equal(paused.phase, 'paused');
    assert.equal(paused.tick, 10);
    paused.resume();
    paused.tickOnce({});
    assert.equal(paused.phase, 'playing');
    assert.equal(paused.tick, 11);
});

test('RESTART-01 · restart returns to wave 1 with full HP, full ammo and tick 0', () => {
    const world = new World({ seed: DEFAULT_SEED });
    world.start(DEFAULT_SEED);
    tickN(world, 120, { moveX: 1, fire: true, aimX: 100, aimY: 0 });
    assert.ok(world.tick > 0);
    world.restart();
    assert.equal(world.phase, 'playing');
    assert.equal(world.tick, 0);
    assert.equal(world.wave, 1);
    assert.equal(world.player.hp, PLAYER.maxHp);
    assert.deepEqual(world.player.ammo, WEAPONS.map((w) => w.magazine));
    assert.equal(world.enemies.length, 0);
    assert.equal(world.score, 0);
});

test('DETERMINISM-01 · same seed + inputs gives the same hash; different seed does not', () => {
    const inputs = [];
    for (let i = 0; i < 240; i += 1) {
        inputs.push({ moveX: Math.sin(i / 13), moveY: Math.cos(i / 17), aimX: 100, aimY: 100, fire: i % 5 === 0, dash: i === 30 });
    }
    const a = new World({ seed: 1234 });
    const b = new World({ seed: 1234 });
    const c = new World({ seed: 1235 });
    a.start(1234);
    b.start(1234);
    c.start(1235);
    for (const input of inputs) {
        a.tickOnce(input);
        b.tickOnce(input);
        c.tickOnce(input);
    }
    assert.equal(a.stateHash(), b.stateHash());
    assert.notEqual(a.stateHash(), c.stateHash());
});

test('REPLAY-01 · recorded 4066-frame winning input script reproduces victory and hash', { skip: referenceOnlySkip }, () => {
    const replay = readFixture('replay-win.json');
    const first = new World({ seed: replay.seed });
    const resultA = runRecorded(first, replay);
    const second = new World({ seed: replay.seed });
    const resultB = runRecorded(second, replay);
    assert.equal(resultA.result, 'victory');
    assert.equal(resultA.hash, replay.expect.hash);
    assert.equal(resultA.tick, replay.expect.tick);
    assert.equal(resultA.score, replay.expect.score);
    assert.equal(resultB.hash, resultA.hash);
    assert.equal(first.stateHash(), second.stateHash());
});

test('REPLAY-02 · recorded 537-frame no-input run reproduces defeat and hash', { skip: referenceOnlySkip }, () => {
    const replay = readFixture('replay-idle-lose.json');
    const world = new World({ seed: replay.seed });
    const result = runRecorded(world, replay);
    assert.equal(result.result, 'defeat');
    assert.equal(result.hash, replay.expect.hash);
    assert.equal(result.tick, replay.expect.tick);
    assert.equal(result.score, 0);
});

test('BUILD-01 · prebuilt web-mobile entry and Cocos engine bundle are present', { skip: referenceOnlySkip }, () => {
    const web = path.join(root, 'reference', 'build', 'web-mobile');
    assert.ok(fs.existsSync(path.join(web, 'index.html')));
    assert.ok(fs.existsSync(path.join(web, 'cocos-js', 'cc.js')));
    const html = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
    assert.ok(html.includes('Cocos'));
});
