export type Phase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type EnemyType = 'grunt' | 'spitter' | 'charger' | 'bomber' | 'boss';

export type ChargeState = 'approach' | 'telegraph' | 'charge' | 'recover';

/**
 * One 60 Hz input frame. Every field is optional. Missing fields mean
 * "no command" (move = 0, fire/dash/reload = false, weapon = no change).
 * aimX/aimY are arena-local coordinates, the same coordinate system as the
 * Cocos Canvas child used by the game.
 */
export interface InputFrame {
    moveX?: number;
    moveY?: number;
    aimX?: number;
    aimY?: number;
    fire?: boolean;
    dash?: boolean;
    reload?: boolean;
    weapon?: number;
}

export interface Replay {
    seed: number;
    inputs: InputFrame[];
    [key: string]: unknown;
}

export interface WorldOptions {
    seed?: number;
    startPlaying?: boolean;
    spawnEnabled?: boolean;
    wavesEnabled?: boolean;
}

export interface PlayerSnapshot {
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

export interface EnemySnapshot {
    id: number;
    type: string;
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
}

export interface BulletSnapshot {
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
}

export interface StatsSnapshot {
    kills: number;
    shotsFired: number;
    damageDealt: number;
    damageTaken: number;
    dashes: number;
}

export interface WorldSnapshot {
    specVersion: number;
    seed: number;
    phase: Phase;
    tick: number;
    time: number;
    wave: number;
    waveName: string;
    waveState: string;
    waveElapsedTicks: number;
    spawnIndex: number;
    intermissionTicks: number;
    endTick: number;
    score: number;
    nextId: number;
    rngState: number;
    player: PlayerSnapshot;
    enemies: EnemySnapshot[];
    bullets: BulletSnapshot[];
    stats: StatsSnapshot;
}

export interface ResultSummary {
    result: 'victory' | 'defeat';
    seed: number;
    tick: number;
    wave: number;
    score: number;
    hp: number;
    hash: string;
}
