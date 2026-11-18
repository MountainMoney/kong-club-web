"""Build the buy-menu card backdrops (VA1 + VA7, Nov 17 2026) from Kong Club's own jungle art.

Run from apps/kong_club:  python scripts/make-card-backdrops.py
Writes static/assets/kc-cards/bg-{desktop,mobile,confirm}-{card}.png (see ggUi/offers.ts `backdrop`).
"""
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
BG = ROOT / 'src/assets/sprites/background'
OUT = ROOT / 'static/assets/kc-cards'

SCENES = {
    'jungle': [f'jungle_bg_layer{i}.png' for i in range(1, 6)],
    'sunny': ['sunny_sky.png', 'sunny_back.png', 'sunny_trees.png', 'sunny_bush.png'],
    'midnight': ['midnight_sky.png', 'midnight_back.png', 'midnight_trees.png', 'midnight_bush.png'],
}
# card: (scene, focus x, focus y, share of scene width shown)
CARDS = {
    'Lobby': ('jungle', 0.62, 0.42, 0.55),    # Ante
    'Feature': ('jungle', 0.16, 0.55, 0.55),
    'Peak': ('sunny', 0.20, 0.35, 0.55),      # Trifecta (VA7: no old jungle_bg_super art)
    'See': ('sunny', 0.50, 0.55, 0.70),       # See bonus scene
    'Hear': ('midnight', 0.50, 0.55, 0.70),   # Hear bonus scene
    'Gamble': ('midnight', 0.18, 0.40, 0.55), # Mystery (VA7: no old jungle_bg_super art)
}
CUTS = {'desktop': (450, 215), 'mobile': (448, 168), 'confirm': (320, 220)}


def compose(names):
    base = None
    for name in names:
        layer = Image.open(BG / name).convert('RGBA').resize((1920, 1080))
        base = layer if base is None else Image.alpha_composite(base, layer)
    return base.convert('RGB')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    scenes = {key: compose(names) for key, names in SCENES.items()}
    for card, (scene, fx, fy, zoom) in CARDS.items():
        src = scenes[scene]
        W, H = src.size
        for cut, (cw, ch) in CUTS.items():
            w = W * zoom
            h = w * ch / cw
            if h > H:
                h = H
                w = h * cw / ch
            x0 = min(max(fx * W - w / 2, 0), W - w)
            y0 = min(max(fy * H - h / 2, 0), H - h)
            im = src.crop((round(x0), round(y0), round(x0 + w), round(y0 + h)))
            im = im.resize((cw, ch), Image.LANCZOS)
            # VA7 (Nov 17): dark, muted Gaia's Grotto-style cards so the big art pops.
            im = ImageEnhance.Color(im).enhance(0.7)
            im = ImageEnhance.Brightness(im).enhance(0.48)
            # Darken toward the right half, where the title and copy sit.
            shade = Image.linear_gradient('L').rotate(90).resize(im.size)
            shade = shade.point(lambda v: int(255 - v * 0.6)).transpose(Image.FLIP_LEFT_RIGHT)
            im = Image.composite(im, Image.new('RGB', im.size), shade)
            im.save(OUT / f'bg-{cut}-{card.lower()}.png', optimize=True)
    print('wrote', OUT)


if __name__ == '__main__':
    main()
