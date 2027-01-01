import {
    _decorator,
    Color,
    Component,
    Graphics,
    HorizontalTextAlignment,
    Label,
    Node,
    UITransform,
    VerticalTextAlignment,
} from 'cc';
import { ARENA, COLORS } from './sim/config';

const { ccclass } = _decorator;

function col(hex: number, alpha = 255): Color {
    return new Color((hex >> 16) & 255, (hex >> 8) & 255, hex & 255, alpha);
}

/**
 * STARTER PLACEHOLDER.
 *
 * The real task is to implement the deterministic simulation in
 * assets/scripts/sim/world.ts and replace this placeholder with the game
 * renderer / input layer described in ../TASK.md.
 */
@ccclass('GameRoot')
export class GameRoot extends Component {
    private gfx!: Graphics;

    protected onLoad(): void {
        const field = new Node('Field');
        field.layer = this.node.layer;
        field.addComponent(UITransform);
        this.node.addChild(field);
        this.gfx = field.addComponent(Graphics);

        this.makeLabel('StarterTag', -620, 350, HorizontalTextAlignment.LEFT, VerticalTextAlignment.TOP, 15, 20, new Color(255, 190, 110, 255), 'STARTER / NOT IMPLEMENTED');
        this.makeLabel('Title', 0, 52, HorizontalTextAlignment.CENTER, VerticalTextAlignment.CENTER, 44, 52, new Color(160, 245, 255, 255), 'OVERLOAD CORRIDOR', true);
        this.makeLabel(
            'Sub',
            0,
            -28,
            HorizontalTextAlignment.CENTER,
            VerticalTextAlignment.CENTER,
            19,
            27,
            new Color(236, 244, 255, 255),
            'STARTER PROJECT\nImplement World in assets/scripts/sim/world.ts\nSee ../TASK.md for the full requirement',
        );
        this.makeLabel(
            'Bottom',
            0,
            -341,
            HorizontalTextAlignment.CENTER,
            VerticalTextAlignment.CENTER,
            13,
            18,
            new Color(113, 139, 168, 255),
            'Cocos Creator 3.8.8  ·  1280×720  ·  fixed 60 Hz target  ·  source: starter/',
        );

        this.draw();
    }

    private makeLabel(
        name: string,
        x: number,
        y: number,
        horizontal: HorizontalTextAlignment,
        vertical: VerticalTextAlignment,
        fontSize: number,
        lineHeight: number,
        color: Color,
        text: string,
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
        label.string = text;
        return label;
    }

    private draw(): void {
        const g = this.gfx;
        g.clear();

        g.fillColor = col(COLORS.bg);
        g.rect(-640, -360, 1280, 720);
        g.fill();

        g.fillColor = col(0x080c14);
        g.rect(-640, ARENA.halfH, 1280, 360 - ARENA.halfH);
        g.fill();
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

        g.fillColor = col(COLORS.player, 50);
        g.circle(0, -180, 28);
        g.fill();
        g.fillColor = col(COLORS.player);
        g.circle(0, -180, 18);
        g.fill();
        g.fillColor = col(COLORS.playerCore);
        g.circle(0, -180, 7);
        g.fill();
    }
}
