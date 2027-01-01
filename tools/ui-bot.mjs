/**
 * State-assisted UI agent (engineering self-test).
 *
 * This is NOT the official scored Agent playtest. It reads the read-only
 * `window.__OC_TEST__.getState()` from the test-mode page and sends real
 * keyboard/mouse events to the running Cocos build. It never calls runReplay,
 * never mutates state, and never uses the replay fixtures.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { listenStatic } from './static-server.mjs';
import { botDecide } from './bot.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const evidence = path.join(root, 'evidence');
const shots = path.join(evidence, 'screenshots');
fs.mkdirSync(shots, { recursive: true });

const seedArg = process.argv.find((arg) => arg.startsWith('--seed='));
const seed = seedArg ? Number(seedArg.split('=')[1]) : 20261229;
const maxSeconds = Number((process.argv.find((arg) => arg.startsWith('--seconds=')) || '--seconds=150').split('=')[1]);

const browserArgs = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-dev-shm-usage',
];

let server;
let browser;
const summary = {
    kind: 'state-assisted UI self-test',
    note: 'Read-only getState from ?test=1; real keyboard/mouse events; no runReplay; not the official normal-URL Agent protocol.',
    seed,
    startedAt: new Date().toISOString(),
    node: process.version,
    attempts: [],
    inputsSent: 0,
};

try {
    server = await listenStatic(path.join(root, 'reference', 'build', 'web-mobile'), 0);
    browser = await chromium.launch({
        headless: true,
        channel: process.env.PW_CHANNEL || 'chrome',
        args: browserArgs,
    });
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('console', (message) => {
        if (message.type() === 'error') {
            errors.push(message.text());
        }
    });
    page.on('pageerror', (error) => errors.push(`PAGEERROR: ${String(error)}`));
    await page.goto(`${server.url}/?test=1&seed=${seed}`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => window.__OC_TEST__ && window.__OC_TEST__.getState, null, { timeout: 30000 });
    await page.waitForTimeout(800);
    const box = await page.locator('canvas').boundingBox();
    await page.click('canvas');
    await page.waitForTimeout(150);

    const memo = {};
    const movement = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
    let mouseDown = false;
    const started = Date.now();
    let lastTick = 0;
    let lastSnapshot = null;

    async function setMove(key, desired) {
        if (movement[key] !== desired) {
            movement[key] = desired;
            if (desired) {
                await page.keyboard.down(key);
            } else {
                await page.keyboard.up(key);
            }
        }
    }

    let iteration = 0;
    while (Date.now() - started < maxSeconds * 1000) {
        const snapshot = await page.evaluate(() => window.__OC_TEST__.getState());
        lastSnapshot = snapshot;
        if (snapshot.phase !== 'playing') {
            break;
        }
        const input = botDecide(snapshot, memo);
        await setMove('KeyD', input.moveX > 0.28);
        await setMove('KeyA', input.moveX < -0.28);
        await setMove('KeyW', input.moveY > 0.28);
        await setMove('KeyS', input.moveY < -0.28);

        if (box) {
            const px = box.x + (input.aimX + 640) * box.width / 1280;
            const py = box.y + (360 - input.aimY) * box.height / 720;
            await page.mouse.move(px, py);
        }
        if (input.fire !== mouseDown) {
            mouseDown = input.fire;
            if (mouseDown) {
                await page.mouse.down();
            } else {
                await page.mouse.up();
            }
        }
        if (input.dash) {
            await page.keyboard.press('Space');
        }
        if (typeof input.weapon === 'number' && input.weapon !== snapshot.player.weapon) {
            await page.keyboard.press(`Digit${input.weapon + 1}`);
        }
        if (input.reload) {
            await page.keyboard.press('KeyR');
        }
        summary.inputsSent += 1;
        iteration += 1;
        if (iteration % 120 === 0) {
            lastTick = snapshot.tick;
        }
        if (iteration === 240) {
            await page.screenshot({ path: path.join(shots, 'ui-bot-gameplay.png') });
        }
        await page.waitForTimeout(16);
    }

    for (const key of Object.keys(movement)) {
        if (movement[key]) {
            await page.keyboard.up(key);
        }
    }
    if (mouseDown) {
        await page.mouse.up();
        mouseDown = false;
    }
    await page.waitForTimeout(200);
    const finalState = await page.evaluate(() => window.__OC_TEST__.getState());
    const result = await page.evaluate(() => window.__OC_RESULT__ || null);
    const shotPath = path.join(shots, 'ui-bot-result.png');
    await page.screenshot({ path: shotPath });
    summary.finishedAt = new Date().toISOString();
    summary.seconds = Math.round((Date.now() - started) / 100) / 10;
    summary.result = result;
    summary.finalState = {
        phase: finalState.phase,
        tick: finalState.tick,
        time: finalState.time,
        wave: finalState.wave,
        score: finalState.score,
        hp: finalState.player.hp,
        hash: await page.evaluate(() => window.__OC_TEST__.getHash()),
    };
    summary.errors = errors;
    summary.screenshots = ['evidence/screenshots/ui-bot-gameplay.png', 'evidence/screenshots/ui-bot-result.png'];
    fs.writeFileSync(path.join(evidence, 'ui-bot.json'), JSON.stringify(summary, null, 2) + '\n');
    console.log(JSON.stringify({
        result: summary.result,
        finalState: summary.finalState,
        seconds: summary.seconds,
        inputsSent: summary.inputsSent,
        errors: summary.errors,
    }, null, 2));
    await context.close();
} catch (error) {
    summary.finishedAt = new Date().toISOString();
    summary.failure = String(error && error.stack ? error.stack : error);
    fs.writeFileSync(path.join(evidence, 'ui-bot.json'), JSON.stringify(summary, null, 2) + '\n');
    console.error(error);
    process.exitCode = 1;
} finally {
    if (browser) {
        await browser.close().catch(() => {});
    }
    if (server) {
        await server.close().catch(() => {});
    }
}
