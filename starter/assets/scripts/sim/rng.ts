/**
 * Deterministic PRNG (mulberry32). The state is part of the saved/hashed
 * simulation state, so a replay can resume from any tick.
 */
export function normalizeSeed(seed: number | string | null | undefined): number {
    const n = Number(seed);
    if (!Number.isFinite(n)) {
        return 20261229;
    }
    return (Math.trunc(n) >>> 0);
}

export class Rng {
    public state: number;

    constructor(seed: number) {
        this.state = normalizeSeed(seed);
    }

    public next(): number {
        let a = this.state | 0;
        a = (a + 0x6d2b79f5) | 0;
        this.state = a;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    public range(min: number, max: number): number {
        return min + (max - min) * this.next();
    }

    public pick(count: number): number {
        return Math.floor(this.next() * count);
    }
}
