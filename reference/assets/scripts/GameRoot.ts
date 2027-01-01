import {
    _decorator,
    Color,
    Component,
    EventKeyboard,
    EventMouse,
    Graphics,
    HorizontalTextAlignment,
    input,
    Input,
    KeyCode,
    Label,
    Node,
    UITransform,
    Vec3,
    VerticalTextAlignment,
} from 'cc';
import {
    ARENA,
    COLORS,
    FIXED_DT,
    PLAYER,
    SPITTER,
    WEAPONS,
    World,
} from './sim';
import type { InputFrame, Phase, WorldSnapshot } from './sim';

const { ccclass } = _decorator;

interface FxParticle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    ttl: number;
    size: number;
    color: number;
}

function col(hex: number, alpha = 255): Color {
    return new Color((hex >> 16) & 255, (hex >> 8) & 255, hex & 255, alpha);
}

function clamp(value: number, lo: number, hi: number): number {
    return value < lo ? lo : value > hi ? hi : value;
}

function padScore(value: number): string {
    return String(Math.max(0, Math.floor(value))).padStart(6, '0');
}

function formatTime(ticks: number): string {
    const seconds = Math.floor(ticks / 60);
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function polygon(g: Graphics, x: number, y: number, radius: number, sides: number, rotation: number): void {
    for (let i = 0; i < sides; i += 1) {
        const angle = rotation + (i * Math.PI * 2) / sides;
        const px = x + Math.cos(angle) * radius;
        const py = y + Math.sin(angle) * radius;
        if (i === 0) {
            g.moveTo(px, py);
        } else {
            g.lineTo(px, py);
        }
    }
    g.close();
}

@ccclass('GameRoot')
export class GameRoot extends Component {
    private world!: World;
    private gfx!: Graphics;
    private hudLeft!: Label;
    private hudRight!: Label;
    private centerLabel!: Label;
    private subLabel!: Label;
    private bottomLabel!: Label;
    private bossLabel!: Label;

    private pressed = new Set<number>();
    private mouseDown = false;
    private aimX = 0;
    private aimY = 0;
    private accumulator = 0;
    private dashPending = false;
    private reloadPending = false;
    private weaponPending: number | undefined = undefined;
    private fx: FxParticle[] = [];
    private testMode = false;
    private seedFromUrl: number | undefined = undefined;
    private blurHandler: (() => void) | null = null;
    private lastResultHash = '';

    protected onLoad(): void {
        this.parseUrl();
        this.setupView();
        this.world = new World({ seed: this.seedFromUrl });
        this.aimX = this.world.player.aimX;
        this.aimY = this.world.player.aimY;
        this.registerInput();
        this.registerTestHook();
        this.render();
    }

    protected onDestroy(): void {
        input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
        input.off(Input.EventType.MOUSE_DOWN, this.onMouseDown, this);
        input.off(Input.EventType.MOUSE_UP, this.onMouseUp, this);
        input.off(Input.EventType.MOUSE_MOVE, this.onMouseMove, this);
        if (this.blurHandler) {
            window.removeEventListener('blur', this.blurHandler);
            this.blurHandler = null;
        }
        if (this.testMode) {
            delete (globalThis as any).__OC_TEST__;
        }
    }

    private parseUrl(): void {
        if (typeof window === 'undefined') {
            return;
        }
        const params = new URLSearchParams(window.location.search);
        this.testMode = params.get('test') === '1';
        const seedText = params.get('seed');
        if (seedText !== null) {
            const parsed = Number(seedText);
            if (Number.isFinite(parsed)) {
                this.seedFromUrl = parsed;
            }
        }
    }

    /* ------------------------------------------------------------------ view */

    private makeLabel(
        name: string,
        x: number,
        y: number,
        horizontal: HorizontalTextAlignment,
        vertical: VerticalTextAlignment,
        fontSize: number,
        lineHeight: number,
        color: Color,
        bold = false,
    ): Label {
        const node = new Node(name);
        node.layer = this.node.layer;
        const ui = node.addComponent(UITransform);
        ui.setAnchorPoint(
            horizontal === HorizontalTextAlignment.LEFT ? 0 : horizontal === HorizontalTextAlignment.RIGHT ? 1 : 0.5,
            vertical === VerticalTextAlignment.TOP ? 1 : 0.5,
        );
        node.setPosition(x, y, 0);
        this.node.addChild(node);
        const label = node.addComponent(Label);
        label.fontSize = fontSize;
        label.lineHeight = lineHeight;
        label.color = color;
        label.horizontalAlign = horizontal;
        label.verticalAlign = vertical;
        label.enableWrapText = false;
        label.isBold = bold;
        label.string = '';
        return label;
    }

    private setupView(): void {
        const field = new Node('Arena');
        field.layer = this.node.layer;
        field.addComponent(UITransform);
        this.node.addChild(field);
        this.gfx = field.addComponent(Graphics);

        const white = new Color(236, 244, 255, 255);
        const muted = new Color(113, 139, 168, 255);
        const cyan = new Color(160, 245, 255, 255);

        this.hudLeft = this.makeLabel('HudLeft', -620, 350, HorizontalTextAlignment.LEFT, VerticalTextAlignment.TOP, 16, 21, white);
        this.hudRight = this.makeLabel('HudRight', 620, 350, HorizontalTextAlignment.RIGHT, VerticalTextAlignment.TOP, 16, 21, white);
        this.centerLabel = this.makeLabel('Center', 0, 48, HorizontalTextAlignment.CENTER, VerticalTextAlignment.CENTER, 46, 54, cyan, true);
        this.subLabel = this.makeLabel('Sub', 0, -22, HorizontalTextAlignment.CENTER, VerticalTextAlignment.CENTER, 19, 27, white);
        this.bottomLabel = this.makeLabel('Bottom', 0, -341, HorizontalTextAlignment.CENTER, VerticalTextAlignment.CENTER, 13, 18, muted);
        this.bossLabel = this.makeLabel('Boss', 0, 298, HorizontalTextAlignment.CENTER, VerticalTextAlignment.CENTER, 14, 18, new Color(255, 150, 225, 255));

        this.blurHandler = () => {
            this.clearInput();
            if (this.world && this.world.phase === 'playing') {
                this.world.pause();
            }
        };
        window.addEventListener('blur', this.blurHandler);
    }

    private setLabel(label: Label, text: string): void {
        if (label.string !== text) {
            label.string = text;
        }
    }

    /* ----------------------------------------------------------------- input */

    private registerInput(): void {
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
        input.on(Input.EventType.MOUSE_DOWN, this.onMouseDown, this);
        input.on(Input.EventType.MOUSE_UP, this.onMouseUp, this);
        input.on(Input.EventType.MOUSE_MOVE, this.onMouseMove, this);
    }

    private registerTestHook(): void {
        if (!this.testMode) {
            return;
        }
        (globalThis as any).__OC_TEST__ = {
            version: 1,
            getState: () => this.world.snapshot(),
            getHash: () => this.world.stateHash(),
            getResult: () => this.world.result(),
            runReplay: (replay: any, stopTick?: number) => this.runReplay(replay, stopTick),
        };
    }

    private clearInput(): void {
        this.pressed.clear();
        this.mouseDown = false;
        this.dashPending = false;
        this.reloadPending = false;
        this.weaponPending = undefined;
    }

    private updateAimFromEvent(event: EventMouse): void {
        const ui = event.getUILocation();
        const transform = this.node.getComponent(UITransform);
        if (!transform) {
            return;
        }
        const local = transform.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
        this.aimX = local.x;
        this.aimY = local.y;
    }

    private onKeyDown(event: EventKeyboard): void {
        if (this.pressed.has(event.keyCode)) {
            return;
        }
        this.pressed.add(event.keyCode);
        const phase = this.world.phase;

        if (event.keyCode === KeyCode.ENTER) {
            if (phase === 'title') {
                this.startGame();
            } else if (phase === 'victory' || phase === 'defeat') {
                this.restartGame();
            } else if (phase === 'paused') {
                this.resumeGame();
            }
            return;
        }

        if (event.keyCode === KeyCode.ESCAPE || event.keyCode === KeyCode.KEY_P) {
            if (phase === 'playing') {
                this.pauseGame();
            } else if (phase === 'paused') {
                this.resumeGame();
            }
            return;
        }

        if (phase !== 'playing') {
            return;
        }

        if (event.keyCode === KeyCode.SPACE) {
            this.dashPending = true;
        } else if (event.keyCode === KeyCode.KEY_R) {
            this.reloadPending = true;
        } else if (event.keyCode === KeyCode.DIGIT_1) {
            this.weaponPending = 0;
        } else if (event.keyCode === KeyCode.DIGIT_2) {
            this.weaponPending = 1;
        } else if (event.keyCode === KeyCode.DIGIT_3) {
            this.weaponPending = 2;
        }
    }

    private onKeyUp(event: EventKeyboard): void {
        this.pressed.delete(event.keyCode);
    }

    private onMouseDown(event: EventMouse): void {
        if (event.getButton() !== 0) {
            return;
        }
        this.updateAimFromEvent(event);
        const phase = this.world.phase;
        if (phase === 'title') {
            this.startGame();
            this.mouseDown = false;
            return;
        }
        if (phase === 'playing') {
            this.mouseDown = true;
        }
    }

    private onMouseUp(_event: EventMouse): void {
        this.mouseDown = false;
    }

    private onMouseMove(event: EventMouse): void {
        this.updateAimFromEvent(event);
    }

    private buildInput(): InputFrame {
        let moveX = 0;
        let moveY = 0;
        if (this.pressed.has(KeyCode.KEY_A) || this.pressed.has(KeyCode.ARROW_LEFT)) {
            moveX -= 1;
        }
        if (this.pressed.has(KeyCode.KEY_D) || this.pressed.has(KeyCode.ARROW_RIGHT)) {
            moveX += 1;
        }
        if (this.pressed.has(KeyCode.KEY_W) || this.pressed.has(KeyCode.ARROW_UP)) {
            moveY += 1;
        }
        if (this.pressed.has(KeyCode.KEY_S) || this.pressed.has(KeyCode.ARROW_DOWN)) {
            moveY -= 1;
        }
        const frame: InputFrame = {
            moveX,
            moveY,
            aimX: this.aimX,
            aimY: this.aimY,
            fire: this.mouseDown,
        };
        if (this.dashPending) {
            frame.dash = true;
            this.dashPending = false;
        }
        if (this.reloadPending) {
            frame.reload = true;
            this.reloadPending = false;
        }
        if (this.weaponPending !== undefined) {
            frame.weapon = this.weaponPending;
            this.weaponPending = undefined;
        }
        return frame;
    }

    private startGame(): void {
        this.clearInput();
        this.world.start(this.world.seed);
        this.aimX = this.world.player.aimX;
        this.aimY = this.world.player.aimY;
        this.accumulator = 0;
        this.lastResultHash = '';
        delete (globalThis as any).__OC_RESULT__;
        this.render();
    }

    private restartGame(): void {
        this.startGame();
    }

    private pauseGame(): void {
        this.clearInput();
        this.world.pause();
    }

    private resumeGame(): void {
        this.clearInput();
        this.world.resume();
    }

    /* --------------------------------------------------------------- runtime */

    protected update(dt: number): void {
        if (!this.world) {
            return;
        }
        if (this.world.phase === 'playing') {
            this.accumulator += Math.min(Math.max(dt, 0), 0.25);
            let steps = 0;
            while (this.accumulator >= FIXED_DT && steps < 6 && this.world.phase === 'playing') {
                const beforeShots = this.world.stats.shotsFired;
                const beforeDashes = this.world.stats.dashes;
                const beforeHp = this.world.player.hp;
                const input = this.buildInput();
                this.world.tickOnce(input);
                this.captureFx(beforeShots, beforeDashes, beforeHp);
                this.accumulator -= FIXED_DT;
                steps += 1;
            }
            if (steps === 6) {
                this.accumulator = 0;
            }
            if (this.world.phase !== 'playing') {
                this.accumulator = 0;
                this.mouseDown = false;
            }
            this.publishResult();
        } else {
            this.accumulator = 0;
        }
        this.updateFx(Math.min(Math.max(dt, 0), 0.1));
        this.render();
    }

    private publishResult(): void {
        const result = this.world.result();
        if (!result) {
            if ((globalThis as any).__OC_RESULT__) {
                delete (globalThis as any).__OC_RESULT__;
            }
            this.lastResultHash = '';
            return;
        }
        if (result.hash !== this.lastResultHash) {
            this.lastResultHash = result.hash;
            (globalThis as any).__OC_RESULT__ = result;
        }
    }

    private captureFx(beforeShots: number, beforeDashes: number, beforeHp: number): void {
        const p = this.world.player;
        if (this.world.stats.shotsFired > beforeShots) {
            let dx = p.aimX - p.x;
            let dy = p.aimY - p.y;
            const len = Math.hypot(dx, dy) || 1;
            dx /= len;
            dy /= len;
            const weapon = WEAPONS[p.weapon];
            const color = weapon.pierce > 0 ? COLORS.rail : weapon.pellets > 1 ? COLORS.scatter : COLORS.pulse;
            for (let i = 0; i < 3; i += 1) {
                const spread = (i - 1) * 0.22;
                const cos = Math.cos(spread);
                const sin = Math.sin(spread);
                const vx = (dx * cos - dy * sin) * (60 + i * 30);
                const vy = (dx * sin + dy * cos) * (60 + i * 30);
                this.fx.push({
                    x: p.x + dx * (p.radius + 6),
                    y: p.y + dy * (p.radius + 6),
                    vx,
                    vy,
                    age: 0,
                    ttl: 0.12,
                    size: 3 + i,
                    color,
                });
            }
        }
        if (this.world.stats.dashes > beforeDashes) {
            for (let i = 0; i < 6; i += 1) {
                const angle = (i * Math.PI * 2) / 6;
                this.fx.push({
                    x: p.x + Math.cos(angle) * 8,
                    y: p.y + Math.sin(angle) * 8,
                    vx: Math.cos(angle) * 24,
                    vy: Math.sin(angle) * 24,
                    age: 0,
                    ttl: 0.28,
                    size: 5,
                    color: COLORS.dash,
                });
            }
        }
        if (this.world.player.hp < beforeHp) {
            for (let i = 0; i < 8; i += 1) {
                const angle = (i * Math.PI * 2) / 8;
                this.fx.push({
                    x: p.x + Math.cos(angle) * 10,
                    y: p.y + Math.sin(angle) * 10,
                    vx: Math.cos(angle) * 75,
                    vy: Math.sin(angle) * 75,
                    age: 0,
                    ttl: 0.36,
                    size: 4,
                    color: COLORS.hpLow,
                });
            }
        }
    }

    private updateFx(dt: number): void {
        for (const particle of this.fx) {
            particle.age += dt;
            particle.x += particle.vx * dt;
            particle.y += particle.vy * dt;
        }
        this.fx = this.fx.filter((particle) => particle.age < particle.ttl);
    }

    /* ------------------------------------------------------------------ test */

    private runReplay(replay: any, stopTick?: number): any {
        if (!replay || !Array.isArray(replay.inputs)) {
            throw new Error('replay.inputs must be an array of InputFrame objects');
        }
        this.clearInput();
        this.accumulator = 0;
        const seed = Number(replay.seed);
        this.world = new World({ seed });
        this.world.start(seed);
        this.aimX = this.world.player.aimX;
        this.aimY = this.world.player.aimY;
        const limit = typeof stopTick === 'number' && Number.isFinite(stopTick) ? stopTick : Number.POSITIVE_INFINITY;
        const inputs = replay.inputs;
        for (let i = 0; i < inputs.length && this.world.phase === 'playing' && this.world.tick < limit; i += 1) {
            this.world.tickOnce(inputs[i] as InputFrame);
        }
        this.lastResultHash = '';
        this.publishResult();
        this.render();
        return {
            state: this.world.snapshot(),
            hash: this.world.stateHash(),
            result: this.world.result(),
        };
    }

    /* ------------------------------------------------------------------ draw */

    private render(): void {
        if (!this.gfx || !this.world) {
            return;
        }
        const g = this.gfx;
        g.clear();
        this.drawArena(g);
        this.drawBossBar(g);
        this.drawEnemies(g);
        this.drawPlayer(g);
        this.drawBullets(g);
        this.drawFx(g);
        this.renderLabels();
    }

    private drawArena(g: Graphics): void {
        g.fillColor = col(COLORS.bg);
        g.rect(-640, -360, 1280, 720);
        g.fill();

        g.fillColor = col(0x080c14);
        g.rect(-640, ARENA.halfH, 1280, 360 - ARENA.halfH);
        g.fill();
        g.fillColor = col(0x080c14);
        g.rect(-640, -360, 1280, 360 - ARENA.halfH);
        g.fill();

        g.fillColor = col(COLORS.grid, 230);
        for (let x = -ARENA.halfW; x <= ARENA.halfW; x += 60) {
            g.rect(x, -ARENA.halfH, 1, ARENA.halfH * 2);
            g.fill();
        }
        for (let y = -ARENA.halfH; y <= ARENA.halfH; y += 60) {
            g.rect(-ARENA.halfW, y, ARENA.halfW * 2, 1);
            g.fill();
        }

        g.strokeColor = col(COLORS.border);
        g.lineWidth = 2;
        g.rect(-ARENA.halfW, -ARENA.halfH, ARENA.halfW * 2, ARENA.halfH * 2);
        g.stroke();

        g.strokeColor = col(0x7cf0ff, 210);
        g.lineWidth = 3;
        const corner = 34;
        const xs = [-ARENA.halfW, ARENA.halfW];
        const ys = [-ARENA.halfH, ARENA.halfH];
        for (const x of xs) {
            for (const y of ys) {
                const sx = x < 0 ? 1 : -1;
                const sy = y < 0 ? 1 : -1;
                g.moveTo(x, y + sy * corner);
                g.lineTo(x, y);
                g.lineTo(x + sx * corner, y);
            }
        }
        g.stroke();
    }

    private enemyColor(type: string): number {
        const colors = COLORS as Record<string, number>;
        return colors[type] === undefined ? COLORS.white : colors[type];
    }

    private drawBossBar(g: Graphics): void {
        const boss = this.world.boss();
        if (!boss) {
            return;
        }
        const width = 420;
        const height = 8;
        const x = -width / 2;
        const y = 278;
        g.fillColor = col(0x172234);
        g.rect(x, y, width, height);
        g.fill();
        g.fillColor = col(COLORS.boss);
        g.rect(x, y, width * clamp(boss.hp / boss.maxHp, 0, 1), height);
        g.fill();
        g.strokeColor = col(0xffffff, 110);
        g.lineWidth = 1;
        g.rect(x, y, width, height);
        g.stroke();
        g.moveTo(x + width * 0.66, y);
        g.lineTo(x + width * 0.66, y + height);
        g.moveTo(x + width * 0.33, y);
        g.lineTo(x + width * 0.33, y + height);
        g.stroke();
    }

    private drawEnemies(g: Graphics): void {
        for (const e of this.world.enemies) {
            const base = this.enemyColor(e.type);
            const body = e.hitFlashTicks > 0 ? col(0xffffff) : col(base);
            const glow = col(base, 70);

            if (e.type === 'boss') {
                const phaseColor = e.phase === 3 ? 0xffe066 : e.phase === 2 ? 0xffa24d : COLORS.boss;
                g.fillColor = col(phaseColor, 45);
                g.circle(e.x, e.y, e.radius + 18 + Math.sin(this.world.tick * 0.12) * 3);
                g.fill();
                g.strokeColor = col(phaseColor, 230);
                g.lineWidth = 3;
                g.circle(e.x, e.y, e.radius);
                g.stroke();
                g.fillColor = col(phaseColor, 90);
                g.circle(e.x, e.y, e.radius - 8);
                g.fill();
                const spin = this.world.tick * 0.035;
                g.strokeColor = col(0xffffff, 180);
                g.lineWidth = 2;
                polygon(g, e.x, e.y, e.radius - 14, 3, spin);
                g.stroke();
                polygon(g, e.x, e.y, e.radius - 26, 3, -spin * 1.4);
                g.stroke();
                g.fillColor = col(0xffffff, 210);
                g.circle(e.x, e.y, 5);
                g.fill();
                if (e.phaseFlashTicks > 0) {
                    const t = 1 - e.phaseFlashTicks / 30;
                    g.strokeColor = col(0xffffff, Math.floor(255 * (1 - t)));
                    g.lineWidth = 4;
                    g.circle(e.x, e.y, e.radius + 20 + t * 80);
                    g.stroke();
                }
                continue;
            }

            g.fillColor = glow;
            g.circle(e.x, e.y, e.radius + 7);
            g.fill();

            if (e.type === 'grunt') {
                g.fillColor = body;
                polygon(g, e.x, e.y, e.radius, 4, Math.PI / 4);
                g.fill();
                g.fillColor = col(0xffffff, 100);
                polygon(g, e.x, e.y, e.radius * 0.42, 4, Math.PI / 4);
                g.fill();
            } else if (e.type === 'spitter') {
                g.fillColor = body;
                polygon(g, e.x, e.y, e.radius, 6, 0);
                g.fill();
                g.fillColor = col(0xffffff, 130);
                g.circle(e.x, e.y, e.radius * 0.34);
                g.fill();
                if (e.fireTimer > 0 && e.fireTimer <= SPITTER.telegraphTicks) {
                    g.strokeColor = col(0xffffff, 190);
                    g.lineWidth = 2;
                    g.circle(e.x, e.y, e.radius + 5 + (SPITTER.telegraphTicks - e.fireTimer) * 0.6);
                    g.stroke();
                }
            } else if (e.type === 'charger') {
                let ax = this.world.player.x - e.x;
                let ay = this.world.player.y - e.y;
                if (e.chargeState === 'telegraph' || e.chargeState === 'charge') {
                    ax = e.chargeDirX;
                    ay = e.chargeDirY;
                }
                const angle = Math.atan2(ay, ax);
                g.fillColor = body;
                g.moveTo(e.x + Math.cos(angle) * (e.radius + 4), e.y + Math.sin(angle) * (e.radius + 4));
                g.lineTo(e.x + Math.cos(angle + 2.35) * e.radius, e.y + Math.sin(angle + 2.35) * e.radius);
                g.lineTo(e.x + Math.cos(angle - 2.35) * e.radius, e.y + Math.sin(angle - 2.35) * e.radius);
                g.close();
                g.fill();
                if (e.chargeState === 'telegraph') {
                    g.strokeColor = col(0xffb347, 150);
                    g.lineWidth = 2;
                    g.moveTo(e.x, e.y);
                    g.lineTo(e.x + e.chargeDirX * 130, e.y + e.chargeDirY * 130);
                    g.stroke();
                }
            } else if (e.type === 'bomber') {
                g.fillColor = body;
                g.circle(e.x, e.y, e.radius);
                g.fill();
                g.fillColor = col(0x1a1010, 255);
                g.circle(e.x, e.y, e.radius * 0.42);
                g.fill();
                if (e.fusing) {
                    const pulse = 0.5 + 0.5 * Math.sin(this.world.tick * 0.5);
                    g.strokeColor = col(0xff7f50, 120 + Math.floor(100 * pulse));
                    g.lineWidth = 2;
                    g.circle(e.x, e.y, 95);
                    g.stroke();
                    g.fillColor = col(0xff7f50, 30 + Math.floor(50 * pulse));
                    g.circle(e.x, e.y, e.radius + 5);
                    g.fill();
                }
            }

            if (e.hp < e.maxHp) {
                const width = e.radius * 2;
                const height = 3;
                const hx = e.x - width / 2;
                const hy = e.y + e.radius + 7;
                g.fillColor = col(0x172234, 230);
                g.rect(hx, hy, width, height);
                g.fill();
                g.fillColor = col(e.hp / e.maxHp > 0.35 ? COLORS.hp : COLORS.hpLow);
                g.rect(hx, hy, width * clamp(e.hp / e.maxHp, 0, 1), height);
                g.fill();
            }
        }
    }

    private drawPlayer(g: Graphics): void {
        const p = this.world.player;
        if (!p.alive) {
            return;
        }
        let dx = p.aimX - p.x;
        let dy = p.aimY - p.y;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len;
        dy /= len;

        if (p.invuln > 0) {
            g.strokeColor = col(p.invuln > 12 ? 0xffffff : COLORS.player, 160);
            g.lineWidth = 2;
            g.circle(p.x, p.y, p.radius + 7 + Math.sin(this.world.tick * 0.4) * 2);
            g.stroke();
        }

        g.fillColor = col(COLORS.player, 55);
        g.circle(p.x, p.y, p.radius + 10);
        g.fill();

        if (p.dashTicksRemaining > 0) {
            for (let i = 1; i <= 4; i += 1) {
                const ghostX = p.x - p.dashVx * 0.012 * i;
                const ghostY = p.y - p.dashVy * 0.012 * i;
                g.fillColor = col(COLORS.dash, 45 - i * 8);
                g.circle(ghostX, ghostY, p.radius - i * 2);
                g.fill();
            }
        }

        g.strokeColor = col(COLORS.player, 140);
        g.lineWidth = 2;
        g.moveTo(p.x + dx * (p.radius + 3), p.y + dy * (p.radius + 3));
        g.lineTo(p.x + dx * (p.radius + 48), p.y + dy * (p.radius + 48));
        g.stroke();

        g.fillColor = col(COLORS.player);
        g.circle(p.x, p.y, p.radius);
        g.fill();
        g.fillColor = col(COLORS.playerCore);
        g.circle(p.x, p.y, p.radius * 0.38);
        g.fill();

        g.fillColor = col(COLORS.playerCore);
        g.circle(p.x + dx * (p.radius + 5), p.y + dy * (p.radius + 5), 2.5);
        g.fill();
    }

    private drawBullets(g: Graphics): void {
        for (const b of this.world.bullets) {
            if (b.owner === 'enemy') {
                g.fillColor = col(COLORS.enemyBullet, 65);
                g.circle(b.x, b.y, b.radius + 6);
                g.fill();
                g.fillColor = col(COLORS.enemyBullet);
                g.circle(b.x, b.y, b.radius);
                g.fill();
                g.fillColor = col(0xffffff, 180);
                g.circle(b.x, b.y, Math.max(1.5, b.radius * 0.35));
                g.fill();
                continue;
            }

            const color = b.damage >= 40 ? COLORS.rail : b.damage <= 5 ? COLORS.scatter : COLORS.pulse;
            if (b.damage >= 40) {
                const speed = Math.hypot(b.vx, b.vy) || 1;
                const ux = b.vx / speed;
                const uy = b.vy / speed;
                g.strokeColor = col(color, 180);
                g.lineWidth = 3;
                g.moveTo(b.x - ux * 28, b.y - uy * 28);
                g.lineTo(b.x + ux * 10, b.y + uy * 10);
                g.stroke();
            }
            g.fillColor = col(color, 80);
            g.circle(b.x, b.y, b.radius + 5);
            g.fill();
            g.fillColor = col(color);
            g.circle(b.x, b.y, b.radius);
            g.fill();
            g.fillColor = col(0xffffff, 200);
            g.circle(b.x, b.y, Math.max(1, b.radius * 0.35));
            g.fill();
        }
    }

    private drawFx(g: Graphics): void {
        for (const particle of this.fx) {
            const alpha = 1 - particle.age / particle.ttl;
            g.fillColor = col(particle.color, Math.floor(180 * alpha));
            g.circle(particle.x, particle.y, particle.size * (0.6 + alpha * 0.7));
            g.fill();
        }
    }

    private renderLabels(): void {
        const w = this.world;
        const phase: Phase = w.phase;
        const p = w.player;
        const weapon = WEAPONS[p.weapon];
        const boss = w.boss();
        const wave = w.snapshot();

        if (phase === 'title') {
            this.setLabel(this.hudLeft, '');
            this.setLabel(this.hudRight, '');
            this.setLabel(this.bossLabel, '');
            this.setLabel(this.centerLabel, 'OVERLOAD CORRIDOR');
            this.setLabel(
                this.subLabel,
                'TOP-DOWN TWIN-STICK SHOOTER  ·  HARD\n4 WAVES + THREE-PHASE OVERSEER\nCLICK OR ENTER TO START',
            );
            this.setLabel(
                this.bottomLabel,
                'WASD MOVE  ·  MOUSE AIM/FIRE  ·  SPACE DASH  ·  1/2/3 WEAPON  ·  R RELOAD  ·  ESC PAUSE',
            );
            if (this.centerLabel.isBold !== true) {
                this.centerLabel.isBold = true;
            }
            return;
        }

        const dashState = p.dashTicksRemaining > 0
            ? 'DASHING'
            : p.dashCd > 0
                ? `DASH ${(p.dashCd / 60).toFixed(1)}s`
                : 'DASH READY';
        const reloadState = p.reloadTicksRemaining > 0 ? '  RELOAD' : '';
        this.setLabel(
            this.hudLeft,
            `HP ${p.hp}/${p.maxHp}   ${dashState}\nWAVE ${w.wave}/5 ${wave.waveName}   ${weapon.name} ${p.ammo[p.weapon]}/${weapon.magazine}${reloadState}`,
        );
        this.setLabel(
            this.hudRight,
            `SCORE ${padScore(w.score)}\nTIME ${formatTime(w.tick)}`,
        );
        this.setLabel(
            this.bossLabel,
            boss ? `OVERSEER  ·  PHASE ${boss.phase}  ·  ${boss.hp}/${boss.maxHp}` : '',
        );

        if (phase === 'playing') {
            this.setLabel(this.centerLabel, '');
            this.setLabel(this.subLabel, '');
            this.setLabel(
                this.bottomLabel,
                'WASD MOVE  ·  MOUSE AIM/FIRE  ·  SPACE DASH  ·  1/2/3 WEAPON  ·  R RELOAD  ·  ESC PAUSE',
            );
        } else if (phase === 'paused') {
            this.setLabel(this.centerLabel, 'PAUSED');
            this.setLabel(this.subLabel, 'ESC / P TO RESUME');
            this.setLabel(this.bottomLabel, 'SIMULATION FROZEN');
        } else if (phase === 'victory') {
            this.setLabel(this.centerLabel, 'CORRIDOR CLEARED');
            this.setLabel(
                this.subLabel,
                `SCORE ${padScore(w.score)}  ·  TIME ${formatTime(w.tick)}\nSEED ${w.seed}\nENTER TO RESTART`,
            );
            this.setLabel(this.bottomLabel, 'OVERSEER TERMINATED');
        } else {
            this.setLabel(this.centerLabel, 'SIGNAL LOST');
            this.setLabel(
                this.subLabel,
                `REACHED WAVE ${w.wave}/5  ·  SCORE ${padScore(w.score)}\nSEED ${w.seed}\nENTER TO RESTART`,
            );
            this.setLabel(this.bottomLabel, 'HP DEPLETED');
        }
    }
}
