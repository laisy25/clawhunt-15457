import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { listenStatic } from '../../tools/static-server.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const evidence = path.join(root, 'evidence');
const shots = path.join(evidence, 'screenshots');
fs.mkdirSync(shots, { recursive: true });

const log = [];
function note(message) {
    log.push(message);
    console.log(message);
}

function readJson(name) {
    return JSON.parse(fs.readFileSync(path.join(root, 'tests', 'fixtures', name), 'utf8'));
}

async function launchBrowser() {
    const args = [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--disable-dev-shm-usage',
    ];
    if (process.env.CHROME_PATH) {
        return chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH, args });
    }
    return chromium.launch({ headless: true, channel: process.env.PW_CHANNEL || 'chrome', args });
}

const summary = {
    package: 'OVERLOAD CORRIDOR',
    startedAt: new Date().toISOString(),
    node: process.version,
    checks: [],
    screenshots: [],
    errors: [],
};

function check(name, condition, detail = '') {
    summary.checks.push({ name, pass: !!condition, detail });
    assert.ok(condition, `${name}${detail ? `: ${detail}` : ''}`);
}

let browser;
let server;
try {
    const winReplay = readJson('replay-win.json');
    const loseReplay = readJson('replay-idle-lose.json');
    server = await listenStatic(path.join(root, 'reference', 'build', 'web-mobile'), 0);
    note(`serving reference build at ${server.url}`);
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', (message) => {
        if (message.type() === 'error') {
            consoleErrors.push(message.text());
        }
    });
    page.on('pageerror', (error) => consoleErrors.push(`PAGEERROR: ${String(error)}`));

    await page.goto(`${server.url}/?test=1`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => window.__OC_TEST__ && window.__OC_TEST__.getState, null, { timeout: 30000 });
    await page.waitForTimeout(1000);

    const canvas = await page.evaluate(() => {
        const c = document.querySelector('canvas');
        return c ? { width: c.width, height: c.height } : null;
    });
    check('canvas is 1280x720', canvas && canvas.width === 1280 && canvas.height === 720, JSON.stringify(canvas));

    let state = await page.evaluate(() => window.__OC_TEST__.getState());
    check('starts at title with zero ticks', state.phase === 'title' && state.tick === 0, `${state.phase}/${state.tick}`);
    await page.screenshot({ path: path.join(shots, '01-title.png') });
    summary.screenshots.push('evidence/screenshots/01-title.png');

    // ------------------------------------------------------------------ real input
    await page.click('canvas');
    await page.waitForTimeout(250);
    state = await page.evaluate(() => window.__OC_TEST__.getState());
    check('a title click starts a playable run', state.phase === 'playing' && state.tick > 0, `${state.phase}/${state.tick}`);

    await page.keyboard.down('KeyD');
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyD');
    const afterMove = await page.evaluate(() => window.__OC_TEST__.getState());
    check('WASD moves the player', afterMove.player.x > 20, `x=${afterMove.player.x}`);

    await page.mouse.move(760, 300);
    await page.mouse.down();
    await page.waitForTimeout(500);
    await page.mouse.up();
    const afterFire = await page.evaluate(() => window.__OC_TEST__.getState());
    check('mouse fire consumes ammunition and produces shots', afterFire.stats.shotsFired > 0 && afterFire.player.ammo[0] < 12, `shots=${afterFire.stats.shotsFired} ammo=${afterFire.player.ammo}`);

    await page.keyboard.press('KeyR');
    await page.waitForTimeout(120);
    const afterReload = await page.evaluate(() => window.__OC_TEST__.getState());
    check('R starts a reload', afterReload.player.reloadTicksRemaining > 0, `reload=${afterReload.player.reloadTicksRemaining}`);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const paused = await page.evaluate(() => window.__OC_TEST__.getState());
    await page.waitForTimeout(400);
    const pausedAgain = await page.evaluate(() => window.__OC_TEST__.getState());
    check('Escape pauses and freezes the simulation', paused.phase === 'paused' && paused.tick === pausedAgain.tick, `${paused.phase} ${paused.tick}->${pausedAgain.tick}`);
    await page.screenshot({ path: path.join(shots, '02-paused.png') });
    summary.screenshots.push('evidence/screenshots/02-paused.png');

    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    const resumed = await page.evaluate(() => window.__OC_TEST__.getState());
    check('Escape resumes the simulation', resumed.phase === 'playing' && resumed.tick > paused.tick, `${resumed.phase}/${resumed.tick}`);

    await page.keyboard.press('Digit2');
    await page.waitForTimeout(120);
    const afterSwitch = await page.evaluate(() => window.__OC_TEST__.getState());
    check('Digit2 switches to the scatter weapon', afterSwitch.player.weapon === 1, `weapon=${afterSwitch.player.weapon}`);

    await page.keyboard.press('Space');
    await page.waitForTimeout(180);
    const afterDash = await page.evaluate(() => window.__OC_TEST__.getState());
    check('Space triggers a dash', afterDash.stats.dashes > 0, `dashes=${afterDash.stats.dashes}`);

    await page.screenshot({ path: path.join(shots, '03-gameplay.png') });
    summary.screenshots.push('evidence/screenshots/03-gameplay.png');

    // --------------------------------------------------------------- winning replay
    const win = await page.evaluate((replay) => {
        const out = window.__OC_TEST__.runReplay(replay);
        return {
            phase: out.state.phase,
            tick: out.state.tick,
            score: out.state.score,
            hp: out.state.player.hp,
            hash: out.hash,
            result: out.result,
            globalResult: window.__OC_RESULT__,
        };
    }, winReplay);
    check('winning replay reaches victory', win.phase === 'victory' && win.result && win.result.result === 'victory', JSON.stringify({ phase: win.phase, result: win.result }));
    check('winning replay matches the Node fixture hash', win.hash === winReplay.expect.hash, `${win.hash} vs ${winReplay.expect.hash}`);
    check('winning replay matches tick/score/HP', win.tick === winReplay.expect.tick && win.score === winReplay.expect.score && win.hp === winReplay.expect.hp, JSON.stringify({ tick: win.tick, score: win.score, hp: win.hp }));
    check('window.__OC_RESULT__ is published', !!win.globalResult && win.globalResult.result === 'victory', JSON.stringify(win.globalResult));
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(shots, '04-victory.png') });
    summary.screenshots.push('evidence/screenshots/04-victory.png');

    // ---------------------------------------------------------------- defeat replay
    const lose = await page.evaluate((replay) => {
        const out = window.__OC_TEST__.runReplay(replay);
        return { phase: out.state.phase, tick: out.state.tick, hp: out.state.player.hp, hash: out.hash, result: out.result };
    }, loseReplay);
    check('idle replay reaches defeat', lose.phase === 'defeat' && lose.result && lose.result.result === 'defeat', JSON.stringify(lose));
    check('defeat replay matches the Node fixture hash', lose.hash === loseReplay.expect.hash, `${lose.hash} vs ${loseReplay.expect.hash}`);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(shots, '05-defeat.png') });
    summary.screenshots.push('evidence/screenshots/05-defeat.png');

    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    const restarted = await page.evaluate(() => window.__OC_TEST__.getState());
    check('Enter restarts after defeat', restarted.phase === 'playing' && restarted.tick < 30 && restarted.player.hp === 100, JSON.stringify({ phase: restarted.phase, tick: restarted.tick, hp: restarted.player.hp }));

    // ---------------------------------------------------------------- boss screenshot
    const boss = await page.evaluate(({ replay, stopTick }) => {
        const out = window.__OC_TEST__.runReplay(replay, stopTick);
        const bossEnemy = out.state.enemies.find((enemy) => enemy.type === 'boss');
        return {
            tick: out.state.tick,
            phase: out.state.phase,
            boss: bossEnemy ? { hp: bossEnemy.hp, phase: bossEnemy.phase } : null,
            hash: out.hash,
        };
    }, { replay: winReplay, stopTick: 3100 });
    check('the winning replay passes the boss phase-2 point', boss.boss && boss.boss.phase === 2 && boss.tick === 3100, JSON.stringify(boss));
    await page.waitForTimeout(80);
    await page.screenshot({ path: path.join(shots, '06-boss.png') });
    summary.screenshots.push('evidence/screenshots/06-boss.png');

    // ---------------------------------------------------------------- console errors
    const relevantErrors = consoleErrors.filter((text) => !text.includes('favicon.ico'));
    summary.errors = relevantErrors;
    check('no browser console/page errors', relevantErrors.length === 0, relevantErrors.join(' | '));

    summary.finishedAt = new Date().toISOString();
    summary.ok = true;
    note(`all checks passed (${summary.checks.length})`);
    fs.writeFileSync(path.join(evidence, 'e2e.json'), JSON.stringify(summary, null, 2) + '\n');
    fs.writeFileSync(path.join(evidence, 'e2e.txt'), log.join('\n') + '\n');
    await context.close();
} catch (error) {
    summary.ok = false;
    summary.finishedAt = new Date().toISOString();
    summary.failure = String(error && error.stack ? error.stack : error);
    fs.writeFileSync(path.join(evidence, 'e2e.json'), JSON.stringify(summary, null, 2) + '\n');
    fs.writeFileSync(path.join(evidence, 'e2e.txt'), log.join('\n') + '\nFAILED: ' + summary.failure + '\n');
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
