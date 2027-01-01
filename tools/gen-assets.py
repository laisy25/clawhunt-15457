#!/usr/bin/env python3
"""Generate the original OVERLOAD CORRIDOR sprite pack.

Everything here is authored for this task package and dedicated to the public
domain (CC0 1.0). The PNGs are raster previews; the SVGs are the editable
vector sources. The Cocos reference build renders its gameplay with
Graphics, while the starter pack gives solvers optional replacement sprites.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SIZES = (128, 128)

COLORS = {
    "player": (79, 240, 192),
    "player_core": (232, 255, 248),
    "grunt": (255, 93, 108),
    "spitter": (199, 146, 255),
    "charger": (255, 179, 71),
    "bomber": (255, 127, 80),
    "boss": (255, 79, 216),
    "pulse": (255, 224, 102),
    "scatter": (255, 154, 77),
    "rail": (124, 240, 255),
    "enemy_bullet": (255, 90, 122),
    "reticle": (255, 120, 140),
}


def rgba(color: tuple[int, int, int], alpha: int = 255) -> tuple[int, int, int, int]:
    return (color[0], color[1], color[2], alpha)


def polygon(points: list[tuple[float, float]]) -> list[tuple[int, int]]:
    return [(int(round(x)), int(round(y))) for x, y in points]


def diamond(cx: float, cy: float, radius: float) -> list[tuple[int, int]]:
    return polygon([(cx, cy - radius), (cx + radius, cy), (cx, cy + radius), (cx - radius, cy)])


def hexagon(cx: float, cy: float, radius: float) -> list[tuple[int, int]]:
    return polygon([
        (cx + math.cos(math.pi / 3 * i) * radius, cy + math.sin(math.pi / 3 * i) * radius)
        for i in range(6)
    ])


def triangle(cx: float, cy: float, radius: float) -> list[tuple[int, int]]:
    return polygon([
        (cx + math.cos(-math.pi / 2 + i * 2 * math.pi / 3) * radius,
         cy + math.sin(-math.pi / 2 + i * 2 * math.pi / 3) * radius)
        for i in range(3)
    ])


def glow(layer: Image.Image, cx: float, cy: float, radius: float, color: tuple[int, int, int], alpha: int) -> None:
    halo = Image.new("RGBA", layer.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(halo)
    d.ellipse([cx - radius, cy - radius, cx + radius, cy + radius], fill=rgba(color, alpha))
    halo = halo.filter(ImageFilter.GaussianBlur(max(2, radius * 0.22)))
    layer.alpha_composite(halo)


def base_canvas() -> Image.Image:
    return Image.new("RGBA", SIZES, (0, 0, 0, 0))


def make_player() -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    glow(img, 64, 64, 52, COLORS["player"], 100)
    draw.ellipse([18, 18, 110, 110], fill=rgba(COLORS["player"], 40), outline=rgba(COLORS["player"], 240), width=4)
    draw.ellipse([34, 34, 94, 94], fill=rgba(COLORS["player"], 235))
    draw.ellipse([52, 52, 76, 76], fill=rgba(COLORS["player_core"], 255))
    draw.line([(64, 8), (64, 40)], fill=rgba(COLORS["player_core"], 230), width=3)
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
<circle cx="64" cy="64" r="46" fill="#4ff0c0" fill-opacity=".35"/>
<circle cx="64" cy="64" r="28" fill="#4ff0c0"/>
<circle cx="64" cy="64" r="12" fill="#e8fff8"/>
<path d="M64 8V40" stroke="#e8fff8" stroke-width="3"/>
</svg>'''
    return img, svg


def make_grunt() -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    glow(img, 64, 64, 48, COLORS["grunt"], 90)
    draw.polygon(diamond(64, 64, 48), fill=rgba(COLORS["grunt"], 235))
    draw.polygon(diamond(64, 64, 19), fill=rgba((255, 255, 255), 120))
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><path d="M64 16L112 64L64 112L16 64Z" fill="#ff5d6c"/><path d="M64 45L83 64L64 83L45 64Z" fill="#fff" fill-opacity=".45"/></svg>'
    return img, svg


def make_spitter() -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    glow(img, 64, 64, 48, COLORS["spitter"], 90)
    draw.polygon(hexagon(64, 64, 48), fill=rgba(COLORS["spitter"], 235))
    draw.ellipse([44, 44, 84, 84], fill=rgba((255, 255, 255), 130))
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><path d="M64 16L106 40L106 88L64 112L22 88L22 40Z" fill="#c792ff"/><circle cx="64" cy="64" r="20" fill="#fff" fill-opacity=".5"/></svg>'
    return img, svg


def make_charger() -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    glow(img, 64, 64, 48, COLORS["charger"], 90)
    draw.polygon(triangle(64, 70, 52), fill=rgba(COLORS["charger"], 235))
    draw.line([(64, 30), (64, 100)], fill=rgba((255, 255, 255), 140), width=4)
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><path d="M64 18L112 110L16 110Z" fill="#ffb347"/><path d="M64 34V104" stroke="#fff" stroke-opacity=".55" stroke-width="4"/></svg>'
    return img, svg


def make_bomber() -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    glow(img, 64, 64, 48, COLORS["bomber"], 100)
    draw.ellipse([20, 24, 108, 112], fill=rgba(COLORS["bomber"], 235))
    draw.ellipse([48, 52, 80, 84], fill=rgba((26, 16, 16), 255))
    draw.line([(64, 28), (80, 8)], fill=rgba((255, 224, 102), 240), width=5)
    draw.ellipse([76, 0, 90, 14], fill=rgba((255, 224, 102), 240))
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><circle cx="64" cy="68" r="44" fill="#ff7f50"/><circle cx="64" cy="68" r="16" fill="#1a1010"/><path d="M64 28L80 8" stroke="#ffe066" stroke-width="5"/><circle cx="83" cy="7" r="7" fill="#ffe066"/></svg>'
    return img, svg


def make_boss() -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    glow(img, 64, 64, 62, COLORS["boss"], 120)
    draw.ellipse([10, 10, 118, 118], fill=rgba(COLORS["boss"], 40), outline=rgba(COLORS["boss"], 240), width=5)
    draw.ellipse([28, 28, 100, 100], fill=rgba(COLORS["boss"], 110), outline=rgba((255, 255, 255), 150), width=2)
    draw.polygon(triangle(64, 64, 32), outline=rgba((255, 255, 255), 210))
    draw.ellipse([56, 56, 72, 72], fill=rgba((255, 255, 255), 230))
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><circle cx="64" cy="64" r="52" fill="none" stroke="#ff4fd8" stroke-width="5"/><circle cx="64" cy="64" r="34" fill="#ff4fd8" fill-opacity=".4" stroke="#fff" stroke-opacity=".6"/><path d="M64 34L90 82L38 82Z" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3"/><circle cx="64" cy="64" r="8" fill="#fff"/></svg>'
    return img, svg


def make_reticle() -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    color = COLORS["reticle"]
    draw.ellipse([40, 40, 88, 88], outline=rgba(color, 235), width=5)
    draw.line([(64, 20), (64, 108)], fill=rgba(color, 210), width=3)
    draw.line([(20, 64), (108, 64)], fill=rgba(color, 210), width=3)
    svg = '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><circle cx="64" cy="64" r="24" fill="none" stroke="#ff788c" stroke-width="5"/><path d="M64 20V108M20 64H108" stroke="#ff788c" stroke-width="3"/></svg>'
    return img, svg


def make_bullet(name: str, color: tuple[int, int, int], radius: float, tail: bool = False) -> tuple[Image.Image, str]:
    img = base_canvas()
    draw = ImageDraw.Draw(img)
    glow(img, 64, 64, radius * 2.4, color, 100)
    if tail:
        draw.line([(64, 108), (64, 54)], fill=rgba(color, 170), width=6)
    draw.ellipse([64 - radius, 64 - radius, 64 + radius, 64 + radius], fill=rgba(color, 245))
    draw.ellipse([64 - radius * 0.35, 64 - radius * 0.35, 64 + radius * 0.35, 64 + radius * 0.35], fill=rgba((255, 255, 255), 230))
    hex_color = "#%02x%02x%02x" % color
    tail_svg = (
        f'<path d="M64 108V54" stroke="{hex_color}" stroke-opacity=".7" stroke-width="6"/>'
        if tail
        else ""
    )
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">'
        f'<circle cx="64" cy="64" r="{radius}" fill="{hex_color}"/>'
        f'<circle cx="64" cy="64" r="{radius * 0.35:.1f}" fill="#fff"/>{tail_svg}</svg>'
    )
    return img, svg


def main() -> None:
    targets = [ROOT / "starter" / "assets" / "art", ROOT / "reference" / "assets" / "art"]
    assets = {
        "player": make_player(),
        "grunt": make_grunt(),
        "spitter": make_spitter(),
        "charger": make_charger(),
        "bomber": make_bomber(),
        "boss": make_boss(),
        "reticle": make_reticle(),
        "bullet_pulse": make_bullet("pulse", COLORS["pulse"], 9),
        "bullet_scatter": make_bullet("scatter", COLORS["scatter"], 7),
        "bullet_rail": make_bullet("rail", COLORS["rail"], 8, tail=True),
        "bullet_enemy": make_bullet("enemy", COLORS["enemy_bullet"], 9),
    }
    manifest_base = {
        "name": "OVERLOAD CORRIDOR original sprite pack",
        "license": "CC0-1.0",
        "generator": "tools/gen-assets.py",
        "dimensions": "128x128 RGBA PNG; SVG 128x128",
        "files": [],
    }
    for name in assets:
        manifest_base["files"].append(f"{name}.png")
        manifest_base["files"].append(f"{name}.svg")
    for target in targets:
        target.mkdir(parents=True, exist_ok=True)
        for name, (image, svg) in assets.items():
            image.save(target / f"{name}.png")
            (target / f"{name}.svg").write_text(svg + "\n", encoding="utf-8")
        (target / "manifest.json").write_text(json.dumps(manifest_base, indent=2) + "\n", encoding="utf-8")
        print(f"wrote {len(assets)} sprite pairs to {target}")


if __name__ == "__main__":
    main()
