/**
 * OVERLOAD CORRIDOR — shared tuning.
 *
 * All timing is expressed in fixed 60 Hz ticks. One tick is 1/60 s.
 * The simulation and the Cocos presentation layer read these same values.
 */
export const SPEC_VERSION = 1;
export const FIXED_TICKS_PER_SECOND = 60;
export const FIXED_DT = 1 / FIXED_TICKS_PER_SECOND;
export const DEFAULT_SEED = 20261229;

export const ARENA = {
    halfW: 600,
    halfH: 270,
};

export const PLAYER = {
    maxHp: 100,
    radius: 18,
    speed: 240,
    spawnX: 0,
    spawnY: -180,
    dashDistance: 180,
    dashTicks: 9,
    dashInvulnTicks: 12,
    dashCooldownTicks: 48,
    hurtInvulnTicks: 36,
};

export const TICKS = {
    intermission: 150,
    spitterTelegraph: 21,
    chargerTelegraph: 30,
    chargerCharge: 27,
    chargerCooldown: 120,
    bomberFuse: 33,
    hitFlash: 5,
    bossPhaseFlash: 30,
    bossInitialAim: 60,
    bossInitialRadial: 120,
};

export interface WeaponDef {
    id: string;
    name: string;
    damage: number;
    intervalTicks: number;
    magazine: number;
    reloadTicks: number;
    bulletSpeed: number;
    bulletRadius: number;
    bulletLifeTicks: number;
    pellets: number;
    spreadRad: number;
    pierce: number;
}

export const WEAPONS: WeaponDef[] = [
    {
        id: 'pulse',
        name: 'PULSE',
        damage: 10,
        intervalTicks: 7,
        magazine: 12,
        reloadTicks: 66,
        bulletSpeed: 900,
        bulletRadius: 4,
        bulletLifeTicks: 72,
        pellets: 1,
        spreadRad: 0,
        pierce: 0,
    },
    {
        id: 'scatter',
        name: 'SCATTER',
        damage: 5,
        intervalTicks: 33,
        magazine: 6,
        reloadTicks: 81,
        bulletSpeed: 820,
        bulletRadius: 3,
        bulletLifeTicks: 57,
        pellets: 6,
        spreadRad: 0.34,
        pierce: 0,
    },
    {
        id: 'rail',
        name: 'RAIL',
        damage: 40,
        intervalTicks: 51,
        magazine: 4,
        reloadTicks: 96,
        bulletSpeed: 1400,
        bulletRadius: 4,
        bulletLifeTicks: 51,
        pellets: 1,
        spreadRad: 0,
        pierce: 3,
    },
];

export interface EnemyDef {
    name: string;
    hp: number;
    speed: number;
    radius: number;
    contactDamage: number;
    score: number;
}

export const ENEMIES: Record<string, EnemyDef> = {
    grunt: {
        name: 'GRUNT',
        hp: 30,
        speed: 95,
        radius: 16,
        contactDamage: 12,
        score: 100,
    },
    spitter: {
        name: 'SPITTER',
        hp: 26,
        speed: 75,
        radius: 16,
        contactDamage: 8,
        score: 150,
    },
    charger: {
        name: 'CHARGER',
        hp: 48,
        speed: 80,
        radius: 18,
        contactDamage: 18,
        score: 200,
    },
    bomber: {
        name: 'BOMBER',
        hp: 20,
        speed: 115,
        radius: 15,
        contactDamage: 0,
        score: 150,
    },
    boss: {
        name: 'OVERSEER',
        hp: 900,
        speed: 50,
        radius: 42,
        contactDamage: 20,
        score: 2000,
    },
};

export const SPITTER = {
    keepMin: 200,
    keepMax: 290,
    fireIntervalTicks: 96,
    telegraphTicks: TICKS.spitterTelegraph,
    bulletSpeed: 320,
    bulletDamage: 8,
    bulletRadius: 6,
    bulletLifeTicks: 240,
};

export const CHARGER = {
    triggerRange: 300,
    telegraphTicks: TICKS.chargerTelegraph,
    chargeTicks: TICKS.chargerCharge,
    cooldownTicks: TICKS.chargerCooldown,
    chargeSpeed: 420,
};

export const BOMBER = {
    triggerRange: 80,
    fuseTicks: TICKS.bomberFuse,
    blastRadius: 95,
    blastDamage: 22,
};

export interface BossPhaseDef {
    aimIntervalTicks: number;
    radialIntervalTicks: number;
    aimCount: number;
    aimSpreadRad: number;
    aimSpeed: number;
    radialCount: number;
    radialSpeed: number;
    bulletDamage: number;
    bulletRadius: number;
    bulletLifeTicks: number;
}

export const BOSS = {
    spawnX: 0,
    spawnY: 180,
    phaseThresholds: [0.66, 0.33],
    phases: [
        {
            aimIntervalTicks: 96,
            radialIntervalTicks: 228,
            aimCount: 3,
            aimSpreadRad: 0.22,
            aimSpeed: 240,
            radialCount: 12,
            radialSpeed: 210,
            bulletDamage: 8,
            bulletRadius: 6,
            bulletLifeTicks: 300,
        },
        {
            aimIntervalTicks: 78,
            radialIntervalTicks: 174,
            aimCount: 5,
            aimSpreadRad: 0.28,
            aimSpeed: 260,
            radialCount: 16,
            radialSpeed: 230,
            bulletDamage: 8,
            bulletRadius: 6,
            bulletLifeTicks: 300,
        },
        {
            aimIntervalTicks: 60,
            radialIntervalTicks: 132,
            aimCount: 5,
            aimSpreadRad: 0.36,
            aimSpeed: 280,
            radialCount: 20,
            radialSpeed: 250,
            bulletDamage: 8,
            bulletRadius: 6,
            bulletLifeTicks: 300,
        },
    ],
};

export interface SpawnEvent {
    atTick: number;
    type: string;
}

export interface WaveDef {
    name: string;
    events: SpawnEvent[];
}

function events(pairs: Array<[number, string]>): SpawnEvent[] {
    return pairs.map(([atTick, type]) => ({ atTick, type }));
}

export const WAVES: WaveDef[] = [
    {
        name: 'PROBE',
        events: events([
            [0, 'grunt'],
            [24, 'grunt'],
            [48, 'grunt'],
            [72, 'grunt'],
            [96, 'grunt'],
        ]),
    },
    {
        name: 'CROSSFIRE',
        events: events([
            [0, 'grunt'],
            [21, 'grunt'],
            [42, 'grunt'],
            [63, 'grunt'],
            [84, 'spitter'],
            [105, 'spitter'],
            [126, 'spitter'],
        ]),
    },
    {
        name: 'BREAKER',
        events: events([
            [0, 'grunt'],
            [18, 'grunt'],
            [36, 'grunt'],
            [54, 'grunt'],
            [72, 'charger'],
            [102, 'charger'],
            [132, 'charger'],
            [162, 'spitter'],
            [186, 'spitter'],
        ]),
    },
    {
        name: 'DEMOLITION',
        events: events([
            [0, 'grunt'],
            [18, 'grunt'],
            [36, 'grunt'],
            [54, 'grunt'],
            [72, 'grunt'],
            [90, 'charger'],
            [120, 'charger'],
            [150, 'charger'],
            [168, 'spitter'],
            [192, 'spitter'],
            [216, 'spitter'],
            [228, 'bomber'],
            [252, 'bomber'],
        ]),
    },
    {
        name: 'OVERSEER',
        events: events([
            [0, 'boss'],
            [540, 'grunt'],
            [561, 'grunt'],
            [1080, 'spitter'],
            [1104, 'spitter'],
            [1620, 'grunt'],
            [1641, 'grunt'],
            [2160, 'spitter'],
            [2520, 'grunt'],
            [2541, 'grunt'],
            [2562, 'grunt'],
        ]),
    },
];

export const COLORS = {
    bg: 0x070a12,
    grid: 0x162235,
    border: 0x3c6b8a,
    player: 0x4ff0c0,
    playerCore: 0xe8fff8,
    pulse: 0xffe066,
    scatter: 0xff9a4d,
    rail: 0x7cf0ff,
    grunt: 0xff5d6c,
    spitter: 0xc792ff,
    charger: 0xffb347,
    bomber: 0xff7f50,
    boss: 0xff4fd8,
    enemyBullet: 0xff5a7a,
    hp: 0x4ff0c0,
    hpLow: 0xff5d6c,
    dash: 0x7cf0ff,
    muted: 0x6f87a6,
    white: 0xffffff,
};
