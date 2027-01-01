import { DEFAULT_SEED } from './config';
import { Rng, normalizeSeed } from './rng';
import type { InputFrame, Phase, ResultSummary, WorldOptions, WorldSnapshot } from './types';

/**
 * Public API skeleton for the 60 Hz simulation.
 *
 * TODO: implement every method below according to ../TASK.md. The state
 * fields are declared so the Cocos renderer and the acceptance suite can rely
 * on stable names. Internal helpers and private state may be added freely.
 */
export class World {
    public specVersion = 1;
    public seed: number;
    public phase: Phase = 'title';
    public tick = 0;
    public wave = 1;
    public waveState = 'idle';
    public waveElapsedTicks = 0;
    public spawnIndex = 0;
    public intermissionTicks = 0;
    public endTick = 0;
    public score = 0;
    public nextId = 1;
    public rng: Rng;
    public player: any = null;
    public enemies: any[] = [];
    public bullets: any[] = [];
    public stats = {
        kills: 0,
        shotsFired: 0,
        damageDealt: 0,
        damageTaken: 0,
        dashes: 0,
    };
    public spawnEnabled: boolean;
    public wavesEnabled: boolean;

    constructor(options: WorldOptions = {}) {
        this.seed = normalizeSeed(options.seed === undefined ? DEFAULT_SEED : options.seed);
        this.spawnEnabled = options.spawnEnabled !== false;
        this.wavesEnabled = options.wavesEnabled !== false;
        this.rng = new Rng(this.seed);
    }

    public start(_seed?: number): WorldSnapshot {
        throw new Error('TODO: implement World.start');
    }

    public restart(_seed?: number): WorldSnapshot {
        throw new Error('TODO: implement World.restart');
    }

    public menu(): WorldSnapshot {
        throw new Error('TODO: implement World.menu');
    }

    public pause(): WorldSnapshot {
        throw new Error('TODO: implement World.pause');
    }

    public resume(): WorldSnapshot {
        throw new Error('TODO: implement World.resume');
    }

    public togglePause(): WorldSnapshot {
        throw new Error('TODO: implement World.togglePause');
    }

    /** Advance exactly one fixed 1/60 s tick with the given InputFrame. */
    public tickOnce(_input: InputFrame = {}): void {
        throw new Error('TODO: implement World.tickOnce');
    }

    public snapshot(): WorldSnapshot {
        throw new Error('TODO: implement World.snapshot');
    }

    public stateHash(): string {
        throw new Error('TODO: implement World.stateHash');
    }

    public result(): ResultSummary | null {
        return null;
    }

    public boss(): any {
        return null;
    }

    public setSpawnEnabled(_enabled: boolean): void {
        throw new Error('TODO: implement World.setSpawnEnabled');
    }

    public setWavesEnabled(_enabled: boolean): void {
        throw new Error('TODO: implement World.setWavesEnabled');
    }

    public clearEnemies(): void {
        throw new Error('TODO: implement World.clearEnemies');
    }

    public spawnEnemy(_type: string, _x?: number, _y?: number): any {
        throw new Error('TODO: implement World.spawnEnemy');
    }

    public setPlayer(_patch: Record<string, unknown>): void {
        throw new Error('TODO: implement World.setPlayer');
    }

    public setBossHp(_hp: number): void {
        throw new Error('TODO: implement World.setBossHp');
    }

    /** Test-fixture helper: place a stationary enemy bullet at (x, y). */
    public injectEnemyBullet(_x: number, _y: number, _damage = 10): void {
        throw new Error('TODO: implement World.injectEnemyBullet');
    }
}
