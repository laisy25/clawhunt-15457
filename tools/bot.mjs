/**
 * Deterministic engineering bot used to (a) generate the winning replay
 * fixture and (b) provide a repeatable full-run smoke test for the reference.
 *
 * It only reads the public WorldSnapshot and returns one InputFrame. It does
 * not mutate the simulation. Recorded inputs therefore remain a valid replay.
 */
const TAU = Math.PI * 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dangerRadius(type) {
  switch (type) {
    case 'grunt': return 105;
    case 'spitter': return 150;
    case 'charger': return 185;
    case 'bomber': return 190;
    case 'boss': return 235;
    default: return 120;
  }
}

export function botDecide(snap, memo = {}) {
  const p = snap.player;
  const enemies = snap.enemies;
  const prev = memo.prev || {};
  const now = snap.time;

  let target = null;
  let targetDist = Infinity;
  for (const e of enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < targetDist) {
      targetDist = d;
      target = e;
    }
  }

  let aimX = p.x + 1;
  let aimY = p.y;
  let weapon = p.weapon;

  if (target) {
    // Lead the target by the bullet travel time. Speeds are known constants
    // from the shared tuning table, so the prediction does not need hidden
    // data.
    const speed = p.weapon === 2 ? 1400 : p.weapon === 1 ? 820 : 900;
    const travel = Math.min(0.45, targetDist / speed);
    const past = prev[target.id];
    let tx = target.x;
    let ty = target.y;
    if (past && now > past.t) {
      const vx = (target.x - past.x) / (now - past.t);
      const vy = (target.y - past.y) / (now - past.t);
      tx += vx * travel;
      ty += vy * travel;
    }
    aimX = tx;
    aimY = ty;

    const reloading = p.reloadTicksRemaining > 0;
    let desired = 0;
    if (targetDist < 185) {
      desired = 1;
    } else if (target.type === 'boss' || target.type === 'charger') {
      desired = 2;
    }
    if (reloading) {
      desired = p.weapon;
    }
    if (desired !== p.weapon && p.ammo[desired] > 0) {
      weapon = desired;
    }
  }

  let mx = 0;
  let my = 0;
  let nearest = null;
  let nearestDist = Infinity;
  for (const e of enemies) {
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 0.001;
    if (d < nearestDist) {
      nearestDist = d;
      nearest = e;
    }
    const danger = dangerRadius(e.type);
    if (d < danger) {
      const strength = ((danger - d) / danger) * (e.type === 'boss' ? 2.0 : 1.5);
      mx += (dx / d) * strength;
      my += (dy / d) * strength;
    }
  }

  if (nearest && nearestDist < 300) {
    const dx = p.x - nearest.x;
    const dy = p.y - nearest.y;
    const d = Math.hypot(dx, dy) || 1;
    // Circle-strafe to avoid being pinned against a wall.
    mx += (dx / d) * 0.55 + (-dy / d) * 0.42;
    my += (dy / d) * 0.55 + (dx / d) * 0.42;
  }

  let dash = false;
  for (const b of snap.bullets) {
    if (b.owner !== 'enemy') {
      continue;
    }
    const dx = p.x - b.x;
    const dy = p.y - b.y;
    const d = Math.hypot(dx, dy) || 0.001;
    if (d < 95) {
      const strength = ((95 - d) / 95) * 3.0;
      mx += (dx / d) * strength;
      my += (dy / d) * strength;
      if (d < 36 && p.dashCd === 0) {
        dash = true;
      }
    }
  }

  // Stay off the arena walls.
  const wallX = 600 - 55;
  const wallY = 270 - 55;
  if (Math.abs(p.x) > wallX) {
    mx += -Math.sign(p.x) * 1.8;
  }
  if (Math.abs(p.y) > wallY) {
    my += -Math.sign(p.y) * 1.8;
  }

  // A small bias toward the centre keeps the orbit from collapsing into a
  // corner when there are no local threats.
  mx += -p.x * 0.0009;
  my += -p.y * 0.0009;

  let len = Math.hypot(mx, my);
  if (len > 0.02) {
    mx /= len;
    my /= len;
  } else {
    mx = 0;
    my = 0;
  }

  if (dash && len < 0.02) {
    if (nearest) {
      const dx = p.x - nearest.x;
      const dy = p.y - nearest.y;
      const d = Math.hypot(dx, dy) || 1;
      mx = dx / d;
      my = dy / d;
    } else {
      mx = 0;
      my = -1;
    }
  }

  // Refresh the position memory after using it for this decision.
  const nextPrev = {};
  for (const e of enemies) {
    nextPrev[e.id] = { x: e.x, y: e.y, t: now };
  }
  memo.prev = nextPrev;

  return {
    moveX: clamp(mx, -1, 1),
    moveY: clamp(my, -1, 1),
    aimX,
    aimY,
    fire: !!target,
    dash,
    weapon,
  };
}

export function runBot(api, options = {}) {
  const {
    seed = 20261229,
    maxTicks = 60 * 60 * 10,
    stopOnBoss = false,
    stopTick = null,
    record = false,
  } = options;
  const memo = {};
  const inputs = [];
  api.start(seed);
  let snap = api.snapshot();
  let ticks = 0;
  while (snap.phase === 'playing' && ticks < maxTicks) {
    if (stopOnBoss && snap.enemies.some((e) => e.type === 'boss')) {
      break;
    }
    if (stopTick !== null && ticks >= stopTick) {
      break;
    }
    const input = botDecide(snap, memo);
    if (record) {
      inputs.push(input);
    }
    api.tickOnce(input);
    snap = api.snapshot();
    ticks += 1;
  }
  return { snapshot: snap, inputs, ticks, result: api.result ? api.result() : null };
}
