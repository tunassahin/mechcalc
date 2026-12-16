"""Render the MechCalc app icons (a gear-and-ruler mark) with Pillow."""

import math
from pathlib import Path

from PIL import Image, ImageDraw

INK, ACCENT, PAPER = (22, 24, 29), (194, 65, 12), (251, 250, 247)


def gear(draw, cx, cy, r_out, r_in, teeth, color):
    pts = []
    for i in range(teeth * 4):
        a = 2 * math.pi * i / (teeth * 4)
        r = r_out if i % 4 in (1, 2) else r_in
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    draw.polygon(pts, fill=color)


def icon(size: int, pad: float = 0.0) -> Image.Image:
    s = size * 4                                   # supersample, then downscale
    img = Image.new("RGB", (s, s), INK)
    d = ImageDraw.Draw(img)
    c = s / 2
    k = 1 - pad
    gear(d, c, c * 0.92, 0.34 * s * k, 0.27 * s * k, 10, ACCENT)
    d.ellipse([c - 0.12 * s * k, c * 0.92 - 0.12 * s * k, c + 0.12 * s * k, c * 0.92 + 0.12 * s * k], fill=INK)
    # ruler bar
    y0 = s * (0.5 + 0.30 * k)
    d.rounded_rectangle([s * (0.5 - 0.36 * k), y0, s * (0.5 + 0.36 * k), y0 + 0.07 * s * k],
                        radius=0.015 * s, fill=PAPER)
    for i in range(9):
        x = s * (0.5 - 0.32 * k) + i * 0.08 * s * k
        d.rectangle([x, y0, x + 0.008 * s, y0 + (0.04 if i % 2 else 0.055) * s * k], fill=INK)
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    out = Path("icons")
    out.mkdir(exist_ok=True)
    icon(192).save(out / "icon-192.png")
    icon(512, pad=0.12).save(out / "icon-512.png")   # safe zone for maskable
    icon(180).save(out / "apple-touch-icon.png")
    print("icons written")
