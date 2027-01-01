import {
    ARENA,
    BOMBER,
    BOSS,
    CHARGER,
    DEFAULT_SEED,
    ENEMIES,
    FIXED_DT,
    PLAYER,
    SPEC_VERSION,
    SPITTER,
    TICKS,
    WAVES,
    WEAPONS,
} from './config';
import { Rng, normalizeSeed } from './rng';
import { hashState } from './hash';
import type {
    BulletSnapshot,
    ChargeState,
    EnemySnapshot,
    EnemyType,
    InputFrame,
    Phase,
    PlayerSnapshot,
    ResultSummary,
    StatsSnapshot,
    WorldOptions,
    WorldSnapshot,
} from './types';

const TAU = Math.PI * 2;
const EPS = 1e-9;

function clamp(value: number, lo: number, hi: number): number {
    return value < lo ? lo : value > hi ? hi : value;
}

function round6(value: number): number {
    return Math.round(value * 1e6) / 1e6;
}

interface PlayerState {
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    radius: number;
    alive: boolean;
    weapon: number;
    ammo: number[];
    fireCd: number;
    reloadTicksRemaining: number;
    dashCd: number;
    dashTicksRemaining: number;
    dashVx: number;
    dashVy: number;
    invuln: number;
    aimX: number;
    aimY: number;
}

interface EnemyState {
    id: number;
    type: EnemyType;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    radius: number;
    hitFlashTicks: number;
    phase: number;
    fireTimer: number;
    chargeState: ChargeState;
    chargeTimer: number;
    chargeCd: number;
    chargeDirX: number;
    chargeDirY: number;
    fusing: boolean;
    fuseTicks: number;
    aimTimer: number;
    radialTimer: number;
    phaseFlashTicks: number;
    selfDestructed: boolean;
}

interface BulletState {
    id: number;
    owner: 'player' | 'enemy';
    x: number;
    y: number;
    vx: number;
    vy: number;
    damage: number;
    radius: number;
    lifeTicks: number;
    pierce: number;
    hitIds: number[];
    dead: boolean;
}

interface StatsState {
    kills: number;
    shotsFired: number;
    damageDealt: number;
    damageTaken: number;
    dashes: number;
}

/**
 * Pure, deterministic 60 Hz simulation for OVERLOAD CORRIDOR.
 *
 * The Cocos renderer only submits InputFrame objects and reads this state.
 * Node tests import the same source through esbuild, so the headless and
 * browser versions execute identical code.
 */
export class World {
    public specVersion = SPEC_VERSION;
    public seed: number;
    public phase: Phase;
    public tick: number;
    public wave: number;
    public waveState: string;
    public waveElapsedTicks: number;
    public spawnIndex: number;
    public intermissionTicks: number;
    public endTick: number;
    public score: number;
    public nextId: number;
    public rng: Rng;
    public player: PlayerState;
    public enemies: EnemyState[];
    public bullets: BulletState[];
    public stats: StatsState;
    public spawnEnabled: boolean;
    public wavesEnabled: boolean;
    private bossKilled: boolean;

    constructor(options: WorldOptions = {}) {
        this.seed = normalizeSeed(options.seed === undefined ? DEFAULT_SEED : options.seed);
        this.spawnEnabled = options.spawnEnabled !== false;
        this.wavesEnabled = options.wavesEnabled !== false;
        this.resetState(this.seed);
        if (options.startPlaying) {
            this.start();
        }
    }

    /* ------------------------------------------------------------------ API */

    public start(seed?: number): WorldSnapshot {
        if (seed !== undefined) {
            this.seed = normalizeSeed(seed);
        }
        this.resetState(this.seed);
        this.phase = 'playing';
        if (this.wavesEnabled) {
            this.beginWave(1);
        } else {
            this.wave = 1;
            this.waveState = 'sandbox';
            this.waveElapsedTicks = 0;
            this.spawnIndex = 0;
        }
        return this.snapshot();
    }

    public restart(seed?: number): WorldSnapshot {
        return this.start(seed === undefined ? this.seed : seed);
    }

    public menu(): WorldSnapshot {
        this.resetState(this.seed);
        return this.snapshot();
    }

    public pause(): WorldSnapshot {
        if (this.phase === 'playing') {
            this.phase = 'paused';
        }
        return this.snapshot();
    }

    public resume(): WorldSnapshot {
        if (this.phase === 'paused') {
            this.phase = 'playing';
        }
        return this.snapshot();
    }

    public togglePause(): WorldSnapshot {
        if (this.phase === 'playing') {
            return this.pause();
        }
        if (this.phase === 'paused') {
            return this.resume();
        }
        return this.snapshot();
    }

    /**
     * Advance exactly one fixed 1/60 s simulation tick. Calling this with the
     * same seed and input sequence always produces the same state and hash.
     */
    public tickOnce(input: InputFrame = {}): void {
        if (this.phase !== 'playing') {
            return;
        }
        this.tick += 1;
        this.updateWave();
        this.updatePlayer(input);
        this.updateEnemies();
        this.updateBullets();
        this.collidePlayerBullets();
        this.collideEnemyBullets();
        this.applyContactDamage();
        this.reapEnemies();
        this.finishTick();
        this.bullets = this.bullets.filter((b) => !b.dead);
    }

    public snapshot(): WorldSnapshot {
        const p = this.player;
        const player: PlayerSnapshot = {
            x: round6(p.x),
            y: round6(p.y),
            hp: p.hp,
            maxHp: p.maxHp,
            radius: p.radius,
            alive: p.alive,
            weapon: p.weapon,
            ammo: [p.ammo[0], p.ammo[1], p.ammo[2]],
            fireCd: p.fireCd,
            reloadTicksRemaining: p.reloadTicksRemaining,
            dashCd: p.dashCd,
            dashTicksRemaining: p.dashTicksRemaining,
            dashVx: round6(p.dashVx),
            dashVy: round6(p.dashVy),
            invuln: p.invuln,
            aimX: round6(p.aimX),
            aimY: round6(p.aimY),
        };

        const enemies: EnemySnapshot[] = this.enemies.map((e) => ({
            id: e.id,
            type: e.type,
            x: round6(e.x),
            y: round6(e.y),
            hp: e.hp,
            maxHp: e.maxHp,
            radius: e.radius,
            hitFlashTicks: e.hitFlashTicks,
            phase: e.phase,
            fireTimer: e.fireTimer,
            chargeState: e.chargeState,
            chargeTimer: e.chargeTimer,
            chargeCd: e.chargeCd,
            chargeDirX: round6(e.chargeDirX),
            chargeDirY: round6(e.chargeDirY),
            fusing: e.fusing,
            fuseTicks: e.fuseTicks,
            aimTimer: e.aimTimer,
            radialTimer: e.radialTimer,
            phaseFlashTicks: e.phaseFlashTicks,
        }));

        const bullets: BulletSnapshot[] = this.bullets.map((b) => ({
            id: b.id,
            owner: b.owner,
            x: round6(b.x),
            y: round6(b.y),
            vx: round6(b.vx),
            vy: round6(b.vy),
            damage: b.damage,
            radius: b.radius,
            lifeTicks: b.lifeTicks,
            pierce: b.pierce,
            hitIds: b.hitIds.slice(),
        }));

        const stats: StatsSnapshot = {
            kills: this.stats.kills,
            shotsFired: this.stats.shotsFired,
            damageDealt: this.stats.damageDealt,
            damageTaken: this.stats.damageTaken,
            dashes: this.stats.dashes,
        };

        return {
            specVersion: this.specVersion,
            seed: this.seed,
            phase: this.phase,
            tick: this.tick,
            time: round6(this.tick / 60),
            wave: this.wave,
            waveName: WAVES[this.wave - 1] ? WAVES[this.wave - 1].name : '',
            waveState: this.waveState,
            waveElapsedTicks: this.waveElapsedTicks,
            spawnIndex: this.spawnIndex,
            intermissionTicks: this.intermissionTicks,
            endTick: this.endTick,
            score: this.score,
            nextId: this.nextId,
            rngState: this.rng.state >>> 0,
            player,
            enemies,
            bullets,
            stats,
        };
    }

    public stateHash(): string {
        return hashState(this.snapshot());
    }

    public result(): ResultSummary | null {
        if (this.phase !== 'victory' && this.phase !== 'defeat') {
            return null;
        }
        return {
            result: this.phase,
            seed: this.seed,
            tick: this.endTick,
            wave: this.wave,
            score: this.score,
            hp: this.player.hp,
            hash: this.stateHash(),
        };
    }

    public boss(): EnemyState | null {
        for (const e of this.enemies) {
            if (e.type === 'boss') {
                return e;
            }
        }
        return null;
    }

    /* -------------------------------------------------------------- fixtures */

    public setSpawnEnabled(enabled: boolean): void {
        this.spawnEnabled = enabled;
    }

    public setWavesEnabled(enabled: boolean): void {
        this.wavesEnabled = enabled;
    }

    public clearEnemies(): void {
        this.enemies = [];
        this.bossKilled = false;
    }

    public spawnEnemy(type: string, x?: number, y?: number): EnemyState {
        if (!ENEMIES[type]) {
            throw new Error(`unknown enemy type: ${type}`);
        }
        if (type === 'boss' && (x === undefined || y === undefined)) {
            return this.makeEnemy(type as EnemyType, BOSS.spawnX, BOSS.spawnY);
        }
        if (x === undefined || y === undefined) {
            const pos = this.spawnPosition();
            return this.makeEnemy(type as EnemyType, pos.x, pos.y);
        }
        return this.makeEnemy(type as EnemyType, clamp(x, -ARENA.halfW + 20, ARENA.halfW - 20), clamp(y, -ARENA.halfH + 20, ARENA.halfH - 20));
    }

    public setPlayer(patch: {
        x?: number;
        y?: number;
        hp?: number;
        aimX?: number;
        aimY?: number;
        weapon?: number;
    }): void {
        const p = this.player;
        if (typeof patch.x === 'number' && Number.isFinite(patch.x)) {
            p.x = clamp(patch.x, -ARENA.halfW + p.radius, ARENA.halfW - p.radius);
        }
        if (typeof patch.y === 'number' && Number.isFinite(patch.y)) {
            p.y = clamp(patch.y, -ARENA.halfH + p.radius, ARENA.halfH - p.radius);
        }
        if (typeof patch.hp === 'number' && Number.isFinite(patch.hp)) {
            p.hp = clamp(patch.hp, 0, p.maxHp);
            p.alive = p.hp > 0;
        }
        if (typeof patch.aimX === 'number' && Number.isFinite(patch.aimX)) {
            p.aimX = patch.aimX;
        }
        if (typeof patch.aimY === 'number' && Number.isFinite(patch.aimY)) {
            p.aimY = patch.aimY;
        }
        if (typeof patch.weapon === 'number' && patch.weapon >= 0 && patch.weapon < WEAPONS.length) {
            p.weapon = patch.weapon;
            p.reloadTicksRemaining = 0;
        }
    }

    public setBossHp(hp: number): void {
        const boss = this.boss();
        if (boss) {
            boss.hp = clamp(hp, 0, boss.maxHp);
        }
    }

    /**
     * Test-fixture helper: place a stationary enemy bullet at (x, y). The
     * acceptance suite uses this instead of touching internal arrays.
     */
    public injectEnemyBullet(x: number, y: number, damage = 10): void {
        this.bullets.push({
            id: this.nextId++,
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

    /* ------------------------------------------------------------- internals */

    private resetState(seed: number): void {
        this.seed = normalizeSeed(seed);
        this.rng = new Rng(this.seed);
        this.phase = 'title';
        this.tick = 0;
        this.wave = 1;
        this.waveState = 'idle';
        this.waveElapsedTicks = 0;
        this.spawnIndex = 0;
        this.intermissionTicks = 0;
        this.endTick = 0;
        this.score = 0;
        this.nextId = 1;
        this.bossKilled = false;
        this.player = {
            x: PLAYER.spawnX,
            y: PLAYER.spawnY,
            hp: PLAYER.maxHp,
            maxHp: PLAYER.maxHp,
            radius: PLAYER.radius,
            alive: true,
            weapon: 0,
            ammo: WEAPONS.map((w) => w.magazine),
            fireCd: 0,
            reloadTicksRemaining: 0,
            dashCd: 0,
            dashTicksRemaining: 0,
            dashVx: 0,
            dashVy: 0,
            invuln: 0,
            aimX: PLAYER.spawnX,
            aimY: PLAYER.spawnY + 100,
        };
        this.enemies = [];
        this.bullets = [];
        this.stats = {
            kills: 0,
            shotsFired: 0,
            damageDealt: 0,
            damageTaken: 0,
            dashes: 0,
        };
    }

    private beginWave(n: number): void {
        this.wave = n;
        this.waveState = n === WAVES.length ? 'boss' : 'spawning';
        this.waveElapsedTicks = 0;
        this.spawnIndex = 0;
        this.intermissionTicks = 0;
    }

    private updateWave(): void {
        if (!this.wavesEnabled) {
            return;
        }
        if (this.intermissionTicks > 0) {
            this.intermissionTicks -= 1;
            if (this.intermissionTicks <= 0) {
                this.intermissionTicks = 0;
                this.beginWave(this.wave + 1);
            }
            return;
        }
        const def = WAVES[this.wave - 1];
        if (!def) {
            return;
        }
        this.waveElapsedTicks += 1;
        while (this.spawnIndex < def.events.length && def.events[this.spawnIndex].atTick <= this.waveElapsedTicks) {
            const event = def.events[this.spawnIndex];
            this.spawnIndex += 1;
            if (this.spawnEnabled) {
                this.spawnEnemy(event.type);
            }
        }
        if (this.wave === WAVES.length) {
            this.waveState = 'boss';
        } else if (this.spawnIndex >= def.events.length) {
            this.waveState = 'clearing';
        } else {
            this.waveState = 'spawning';
        }
    }

    private updatePlayer(input: InputFrame): void {
        const p = this.player;
        const dt = FIXED_DT;

        p.fireCd = Math.max(0, p.fireCd - 1);
        p.dashCd = Math.max(0, p.dashCd - 1);
        p.invuln = Math.max(0, p.invuln - 1);
        if (p.reloadTicksRemaining > 0) {
            p.reloadTicksRemaining -= 1;
            if (p.reloadTicksRemaining === 0) {
                p.ammo[p.weapon] = WEAPONS[p.weapon].magazine;
            }
        }

        if (typeof input.aimX === 'number' && Number.isFinite(input.aimX)) {
            p.aimX = input.aimX;
        }
        if (typeof input.aimY === 'number' && Number.isFinite(input.aimY)) {
            p.aimY = input.aimY;
        }

        if (
            typeof input.weapon === 'number'
            && input.weapon >= 0
            && input.weapon < WEAPONS.length
            && input.weapon !== p.weapon
        ) {
            p.weapon = input.weapon;
            p.reloadTicksRemaining = 0;
        }

        if (input.reload && p.reloadTicksRemaining === 0 && p.ammo[p.weapon] < WEAPONS[p.weapon].magazine) {
            p.reloadTicksRemaining = WEAPONS[p.weapon].reloadTicks;
        }

        let mx = typeof input.moveX === 'number' && Number.isFinite(input.moveX) ? clamp(input.moveX, -1, 1) : 0;
        let my = typeof input.moveY === 'number' && Number.isFinite(input.moveY) ? clamp(input.moveY, -1, 1) : 0;
        const mlen = Math.hypot(mx, my);
        if (mlen > 1) {
            mx /= mlen;
            my /= mlen;
        }

        if (input.dash && p.dashCd === 0 && p.dashTicksRemaining === 0) {
            let dx = 0;
            let dy = 0;
            if (mlen > EPS) {
                dx = mx / mlen;
                dy = my / mlen;
            } else {
                const ax = p.aimX - p.x;
                const ay = p.aimY - p.y;
                const al = Math.hypot(ax, ay);
                if (al > EPS) {
                    dx = ax / al;
                    dy = ay / al;
                } else {
                    dx = 0;
                    dy = 1;
                }
            }
            p.dashTicksRemaining = PLAYER.dashTicks;
            p.dashCd = PLAYER.dashCooldownTicks;
            p.invuln = Math.max(p.invuln, PLAYER.dashInvulnTicks);
            const dashSpeed = PLAYER.dashDistance / (PLAYER.dashTicks * FIXED_DT);
            p.dashVx = dx * dashSpeed;
            p.dashVy = dy * dashSpeed;
            this.stats.dashes += 1;
        }

        if (p.dashTicksRemaining > 0) {
            p.x += p.dashVx * dt;
            p.y += p.dashVy * dt;
            p.dashTicksRemaining -= 1;
        } else {
            p.x += mx * PLAYER.speed * dt;
            p.y += my * PLAYER.speed * dt;
        }

        p.x = clamp(p.x, -ARENA.halfW + p.radius, ARENA.halfW - p.radius);
        p.y = clamp(p.y, -ARENA.halfH + p.radius, ARENA.halfH - p.radius);

        if (input.fire && p.fireCd === 0 && p.reloadTicksRemaining === 0) {
            const weapon = WEAPONS[p.weapon];
            if (p.ammo[p.weapon] <= 0) {
                p.reloadTicksRemaining = weapon.reloadTicks;
            } else {
                this.firePlayerWeapon();
                p.ammo[p.weapon] -= 1;
                p.fireCd = weapon.intervalTicks;
                if (p.ammo[p.weapon] === 0) {
                    p.reloadTicksRemaining = weapon.reloadTicks;
                }
            }
        }
    }

    private firePlayerWeapon(): void {
        const p = this.player;
        const weapon = WEAPONS[p.weapon];
        let ux = p.aimX - p.x;
        let uy = p.aimY - p.y;
        const len = Math.hypot(ux, uy);
        if (len > EPS) {
            ux /= len;
            uy /= len;
        } else {
            ux = 0;
            uy = 1;
        }
        const baseAngle = Math.atan2(uy, ux);
        const count = weapon.pellets;
        for (let i = 0; i < count; i += 1) {
            let angle = baseAngle;
            if (count > 1) {
                const offset = (i - (count - 1) / 2) * ((weapon.spreadRad * 2) / (count - 1));
                angle += offset;
            }
            const dx = Math.cos(angle);
            const dy = Math.sin(angle);
            this.bullets.push({
                id: this.nextId++,
                owner: 'player',
                x: p.x + dx * (p.radius + 4),
                y: p.y + dy * (p.radius + 4),
                vx: dx * weapon.bulletSpeed,
                vy: dy * weapon.bulletSpeed,
                damage: weapon.damage,
                radius: weapon.bulletRadius,
                lifeTicks: weapon.bulletLifeTicks,
                pierce: weapon.pierce,
                hitIds: [],
                dead: false,
            });
        }
        this.stats.shotsFired += count;
    }

    private updateEnemies(): void {
        const dt = FIXED_DT;
        const p = this.player;

        for (const e of this.enemies) {
            if (e.hp <= 0) {
                continue;
            }
            const def = ENEMIES[e.type];
            let dx = p.x - e.x;
            let dy = p.y - e.y;
            const dist = Math.hypot(dx, dy) || 1;
            let ux = dx / dist;
            let uy = dy / dist;

            e.hitFlashTicks = Math.max(0, e.hitFlashTicks - 1);
            e.phaseFlashTicks = Math.max(0, e.phaseFlashTicks - 1);

            if (e.type === 'boss') {
                this.updateBoss(e, ux, uy, dist, dt);
                continue;
            }

            if (e.type === 'spitter') {
                this.updateSpitter(e, ux, uy, dist, dt);
                continue;
            }

            if (e.type === 'charger') {
                this.updateCharger(e, ux, uy, dist, dt);
                continue;
            }

            if (e.type === 'bomber') {
                this.updateBomber(e, ux, uy, dist);
                continue;
            }

            e.x += ux * def.speed * dt;
            e.y += uy * def.speed * dt;
            e.x = clamp(e.x, -ARENA.halfW + e.radius, ARENA.halfW - e.radius);
            e.y = clamp(e.y, -ARENA.halfH + e.radius, ARENA.halfH - e.radius);
        }
    }

    private updateBoss(e: EnemyState, ux: number, uy: number, dist: number, dt: number): void {
        const frac = e.hp / e.maxHp;
        const nextPhase = frac <= BOSS.phaseThresholds[1] ? 3 : frac <= BOSS.phaseThresholds[0] ? 2 : 1;
        if (nextPhase !== e.phase) {
            e.phase = nextPhase;
            e.phaseFlashTicks = TICKS.bossPhaseFlash;
            e.aimTimer = 30;
            e.radialTimer = 45;
        }
        const phaseDef = BOSS.phases[clamp(e.phase, 1, 3) - 1];

        e.aimTimer -= 1;
        e.radialTimer -= 1;
        if (e.aimTimer <= 0) {
            e.aimTimer = phaseDef.aimIntervalTicks;
            const base = Math.atan2(uy, ux);
            for (let i = 0; i < phaseDef.aimCount; i += 1) {
                const offset = (i - (phaseDef.aimCount - 1) / 2) * phaseDef.aimSpreadRad;
                const ang = base + offset;
                this.spawnEnemyBullet(
                    e,
                    Math.cos(ang),
                    Math.sin(ang),
                    phaseDef.aimSpeed,
                    phaseDef.bulletDamage,
                    phaseDef.bulletRadius,
                    phaseDef.bulletLifeTicks,
                );
            }
        }
        if (e.radialTimer <= 0) {
            e.radialTimer = phaseDef.radialIntervalTicks;
            const base = this.tick * 0.13 + e.phase * 0.31;
            for (let i = 0; i < phaseDef.radialCount; i += 1) {
                const ang = base + (i * TAU) / phaseDef.radialCount;
                this.spawnEnemyBullet(
                    e,
                    Math.cos(ang),
                    Math.sin(ang),
                    phaseDef.radialSpeed,
                    phaseDef.bulletDamage,
                    phaseDef.bulletRadius,
                    phaseDef.bulletLifeTicks,
                );
            }
        }

        const def = ENEMIES.boss;
        if (dist > 210) {
            e.x += ux * def.speed * dt;
            e.y += uy * def.speed * dt;
        } else {
            const dir = e.id % 2 === 0 ? 1 : -1;
            e.x += -uy * def.speed * 0.8 * dt * dir;
            e.y += ux * def.speed * 0.8 * dt * dir;
        }
        e.x = clamp(e.x, -ARENA.halfW + e.radius, ARENA.halfW - e.radius);
        e.y = clamp(e.y, -ARENA.halfH + e.radius, ARENA.halfH - e.radius);
    }

    private updateSpitter(e: EnemyState, ux: number, uy: number, dist: number, dt: number): void {
        const def = ENEMIES.spitter;
        e.fireTimer -= 1;
        const telegraphing = e.fireTimer <= SPITTER.telegraphTicks;
        if (!telegraphing) {
            const radial = dist > SPITTER.keepMax ? 1 : dist < SPITTER.keepMin ? -1 : 0;
            const dir = e.id % 2 === 0 ? 1 : -1;
            const strafe = def.speed * 0.75;
            const vx = ux * radial * def.speed + -uy * dir * strafe;
            const vy = uy * radial * def.speed + ux * dir * strafe;
            e.x += vx * dt;
            e.y += vy * dt;
        }
        if (e.fireTimer <= 0) {
            e.fireTimer = SPITTER.fireIntervalTicks;
            this.spawnEnemyBullet(
                e,
                ux,
                uy,
                SPITTER.bulletSpeed,
                SPITTER.bulletDamage,
                SPITTER.bulletRadius,
                SPITTER.bulletLifeTicks,
            );
        }
        e.x = clamp(e.x, -ARENA.halfW + e.radius, ARENA.halfW - e.radius);
        e.y = clamp(e.y, -ARENA.halfH + e.radius, ARENA.halfH - e.radius);
    }

    private updateCharger(e: EnemyState, ux: number, uy: number, dist: number, dt: number): void {
        const def = ENEMIES.charger;
        e.chargeCd = Math.max(0, e.chargeCd - 1);
        if (e.chargeState === 'approach') {
            e.x += ux * def.speed * dt;
            e.y += uy * def.speed * dt;
            if (dist <= CHARGER.triggerRange && e.chargeCd === 0) {
                e.chargeState = 'telegraph';
                e.chargeTimer = CHARGER.telegraphTicks;
                e.chargeDirX = ux;
                e.chargeDirY = uy;
            }
        } else if (e.chargeState === 'telegraph') {
            e.chargeTimer -= 1;
            if (e.chargeTimer <= 0) {
                e.chargeState = 'charge';
                e.chargeTimer = CHARGER.chargeTicks;
            }
        } else if (e.chargeState === 'charge') {
            e.x += e.chargeDirX * CHARGER.chargeSpeed * dt;
            e.y += e.chargeDirY * CHARGER.chargeSpeed * dt;
            e.chargeTimer -= 1;
            if (e.chargeTimer <= 0) {
                e.chargeState = 'recover';
                e.chargeCd = CHARGER.cooldownTicks;
            }
        } else {
            if (e.chargeCd === 0) {
                e.chargeState = 'approach';
            }
        }
        e.x = clamp(e.x, -ARENA.halfW + e.radius, ARENA.halfW - e.radius);
        e.y = clamp(e.y, -ARENA.halfH + e.radius, ARENA.halfH - e.radius);
    }

    private updateBomber(e: EnemyState, ux: number, uy: number, dist: number): void {
        const def = ENEMIES.bomber;
        if (!e.fusing) {
            e.x += ux * def.speed * FIXED_DT;
            e.y += uy * def.speed * FIXED_DT;
            if (dist <= BOMBER.triggerRange) {
                e.fusing = true;
                e.fuseTicks = BOMBER.fuseTicks;
            }
        } else {
            e.fuseTicks -= 1;
            if (e.fuseTicks <= 0) {
                if (dist <= BOMBER.blastRadius) {
                    this.damagePlayer(BOMBER.blastDamage);
                }
                e.hp = 0;
                e.selfDestructed = true;
            }
        }
        e.x = clamp(e.x, -ARENA.halfW + e.radius, ARENA.halfW - e.radius);
        e.y = clamp(e.y, -ARENA.halfH + e.radius, ARENA.halfH - e.radius);
    }

    private updateBullets(): void {
        for (const b of this.bullets) {
            b.x += b.vx * FIXED_DT;
            b.y += b.vy * FIXED_DT;
            b.lifeTicks -= 1;
            if (
                b.lifeTicks <= 0
                || b.x < -ARENA.halfW - 80
                || b.x > ARENA.halfW + 80
                || b.y < -ARENA.halfH - 80
                || b.y > ARENA.halfH + 80
            ) {
                b.dead = true;
            }
        }
    }

    private collidePlayerBullets(): void {
        for (const b of this.bullets) {
            if (b.dead || b.owner !== 'player') {
                continue;
            }
            for (const e of this.enemies) {
                if (e.hp <= 0) {
                    continue;
                }
                if (b.hitIds.indexOf(e.id) >= 0) {
                    continue;
                }
                const rr = b.radius + e.radius;
                const dx = b.x - e.x;
                const dy = b.y - e.y;
                if (dx * dx + dy * dy <= rr * rr) {
                    e.hp = Math.max(0, e.hp - b.damage);
                    e.hitFlashTicks = TICKS.hitFlash;
                    b.hitIds.push(e.id);
                    this.stats.damageDealt += b.damage;
                    if (b.pierce > 0) {
                        b.pierce -= 1;
                    }
                    if (b.pierce <= 0) {
                        b.dead = true;
                        break;
                    }
                }
            }
        }
    }

    private collideEnemyBullets(): void {
        const p = this.player;
        for (const b of this.bullets) {
            if (b.dead || b.owner !== 'enemy') {
                continue;
            }
            const rr = b.radius + p.radius;
            const dx = b.x - p.x;
            const dy = b.y - p.y;
            if (dx * dx + dy * dy <= rr * rr) {
                b.dead = true;
                this.damagePlayer(b.damage);
            }
        }
    }

    private applyContactDamage(): void {
        const p = this.player;
        for (const e of this.enemies) {
            if (e.hp <= 0) {
                continue;
            }
            const contact = ENEMIES[e.type].contactDamage;
            if (contact <= 0) {
                continue;
            }
            const rr = e.radius + p.radius;
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            if (dx * dx + dy * dy <= rr * rr) {
                this.damagePlayer(contact);
            }
        }
    }

    private damagePlayer(amount: number): void {
        const p = this.player;
        if (p.hp <= 0 || amount <= 0 || p.invuln > 0) {
            return;
        }
        p.hp = Math.max(0, p.hp - amount);
        this.stats.damageTaken += amount;
        if (p.hp <= 0) {
            p.alive = false;
            return;
        }
        p.invuln = PLAYER.hurtInvulnTicks;
    }

    private reapEnemies(): void {
        const survivors: EnemyState[] = [];
        for (const e of this.enemies) {
            if (e.hp > 0) {
                survivors.push(e);
                continue;
            }
            if (e.selfDestructed) {
                continue;
            }
            this.stats.kills += 1;
            this.score += ENEMIES[e.type].score;
            if (e.type === 'boss') {
                this.bossKilled = true;
            }
        }
        this.enemies = survivors;
    }

    private finishTick(): void {
        const p = this.player;
        if (p.hp <= 0) {
            this.phase = 'defeat';
            this.endTick = this.tick;
            return;
        }
        if (this.bossKilled) {
            this.phase = 'victory';
            this.endTick = this.tick;
            return;
        }
        if (!this.wavesEnabled) {
            return;
        }
        if (this.wave === WAVES.length) {
            this.waveState = 'boss';
            return;
        }
        const def = WAVES[this.wave - 1];
        if (
            this.spawnEnabled
            && this.spawnIndex >= def.events.length
            && this.enemies.length === 0
            && this.waveState !== 'intermission'
        ) {
            this.waveState = 'intermission';
            this.intermissionTicks = TICKS.intermission;
            p.hp = Math.min(p.maxHp, p.hp + 15);
            p.reloadTicksRemaining = 0;
            for (let i = 0; i < WEAPONS.length; i += 1) {
                p.ammo[i] = WEAPONS[i].magazine;
            }
        }
    }

    private spawnEnemyBullet(
        e: EnemyState,
        ux: number,
        uy: number,
        speed: number,
        damage: number,
        radius: number,
        lifeTicks: number,
    ): void {
        this.bullets.push({
            id: this.nextId++,
            owner: 'enemy',
            x: e.x + ux * (e.radius + 4),
            y: e.y + uy * (e.radius + 4),
            vx: ux * speed,
            vy: uy * speed,
            damage,
            radius,
            lifeTicks,
            pierce: 0,
            hitIds: [],
            dead: false,
        });
    }

    private spawnPosition(): { x: number; y: number } {
        const margin = 50;
        let bestX = 0;
        let bestY = ARENA.halfH - margin;
        let bestDistance = -1;
        for (let attempt = 0; attempt < 12; attempt += 1) {
            const side = this.rng.pick(4);
            let x = 0;
            let y = 0;
            if (side === 0) {
                x = -ARENA.halfW + margin;
                y = this.rng.range(-ARENA.halfH + margin, ARENA.halfH - margin);
            } else if (side === 1) {
                x = ARENA.halfW - margin;
                y = this.rng.range(-ARENA.halfH + margin, ARENA.halfH - margin);
            } else if (side === 2) {
                x = this.rng.range(-ARENA.halfW + margin, ARENA.halfW - margin);
                y = -ARENA.halfH + margin;
            } else {
                x = this.rng.range(-ARENA.halfW + margin, ARENA.halfW - margin);
                y = ARENA.halfH - margin;
            }
            const distance = Math.hypot(x - this.player.x, y - this.player.y);
            if (distance >= 240) {
                return { x, y };
            }
            if (distance > bestDistance) {
                bestDistance = distance;
                bestX = x;
                bestY = y;
            }
        }
        return { x: bestX, y: bestY };
    }

    private makeEnemy(type: EnemyType, x: number, y: number): EnemyState {
        const def = ENEMIES[type];
        const id = this.nextId++;
        const enemy: EnemyState = {
            id,
            type,
            x,
            y,
            hp: def.hp,
            maxHp: def.hp,
            radius: def.radius,
            hitFlashTicks: 0,
            phase: type === 'boss' ? 1 : 0,
            fireTimer: type === 'spitter' ? 60 + (id % 3) * 20 : 0,
            chargeState: 'approach',
            chargeTimer: 0,
            chargeCd: 0,
            chargeDirX: 0,
            chargeDirY: 0,
            fusing: false,
            fuseTicks: 0,
            aimTimer: type === 'boss' ? TICKS.bossInitialAim : 0,
            radialTimer: type === 'boss' ? TICKS.bossInitialRadial : 0,
            phaseFlashTicks: 0,
            selfDestructed: false,
        };
        this.enemies.push(enemy);
        return enemy;
    }
}
