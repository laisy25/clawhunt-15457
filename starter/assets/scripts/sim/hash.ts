export function fnv1a32(text: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i += 1) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Hash a JSON-serializable snapshot. Numbers are rounded to six decimals so
 * that hash comparisons focus on simulation state rather than display noise.
 * JSON object key order is the fixed insertion order used by World.snapshot().
 */
export function hashState(snapshot: unknown): string {
    const json = JSON.stringify(snapshot, (_key, value) => {
        if (typeof value === 'number') {
            return Math.round(value * 1e6) / 1e6;
        }
        return value;
    });
    return fnv1a32(json || 'null');
}
