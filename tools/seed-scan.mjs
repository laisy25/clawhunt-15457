import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { World, DEFAULT_SEED } from '../tests/.build/sim.mjs';
import { runBot } from './bot.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const seeds = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--write') {
    continue;
  }
  if (args[i] === '--seeds') {
    const count = Number(args[i + 1]) || 12;
    for (let n = 0; n < count; n += 1) {
      seeds.push(DEFAULT_SEED + n);
    }
    i += 1;
    continue;
  }
  if (args[i] === '--seed') {
    seeds.push(Number(args[i + 1]));
    i += 1;
  }
}
if (seeds.length === 0) {
  seeds.push(DEFAULT_SEED);
}

const writeIndex = args.indexOf('--write');
const writePath = writeIndex >= 0 ? args[writeIndex + 1] : null;

let best = null;
for (const seed of seeds) {
  const world = new World({ seed });
  const run = runBot(world, { seed, maxTicks: 60 * 60 * 8, record: true });
  const result = world.result();
  const row = {
    seed,
    result: result ? result.result : world.phase,
    ticks: world.tick,
    seconds: Math.round((world.tick / 60) * 10) / 10,
    wave: world.wave,
    score: world.score,
    hp: world.player.hp,
    hash: world.stateHash(),
  };
  console.log(JSON.stringify(row));
  if (result && result.result === 'victory' && (!best || result.tick < best.result.tick)) {
    best = { seed, run, result, world };
  }
}

if (writePath && best) {
  const out = {
    seed: best.seed,
    label: 'bot-win',
    note: 'Recorded inputs from tools/bot.mjs; deterministic engineering self-test, not a human playtest.',
    inputs: best.run.inputs,
    expect: {
      result: best.result.result,
      tick: best.result.tick,
      score: best.result.score,
      wave: best.world.wave,
      hp: best.result.hp,
      hash: best.result.hash,
    },
  };
  fs.mkdirSync(path.dirname(path.resolve(root, writePath)), { recursive: true });
  fs.writeFileSync(path.resolve(root, writePath), JSON.stringify(out, null, 2) + '\n');
  console.log(`wrote ${writePath} (${best.run.inputs.length} input frames)`);
}
