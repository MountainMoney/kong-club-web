# Import the Nov 28 2026 Kong Club art pack (artist's Spine 4.3 exports + stills) into static/assets.
# Usage: python scripts/import-kc-art-pack.py "<unzipped pack folder>"      Needs Pillow + numpy.
#
# - symbols/<X>/<X>.{json,png,atlas.txt} -> static/assets/spines/kcSymbols/<X>/  (atlas.txt renamed .atlas)
# - the pack has one coin (gold). Silver and bronze are the same coin recoloured here, as their own
#   atlas page plus a still, so no runtime filter is needed (Ryan, Nov 28: "Tint the new coin").
# - frame/reel_border.* -> spines/kcFrame/, win/win.* -> spines/kcWin/
# - stills -> sprites/monkeySymbols/ (10.png is the game's T)
import colorsys
import os
import shutil
import sys

import numpy as np
from PIL import Image

PACK = sys.argv[1]
APP = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ASSETS = os.path.join(APP, 'static', 'assets')
SPINES = os.path.join(ASSETS, 'spines')
STILLS = os.path.join(ASSETS, 'sprites', 'monkeySymbols')

SYMBOLS = ['10', 'A', 'BA', 'CG', 'CL', 'CL-empty', 'CO', 'GR', 'J', 'K', 'LE', 'OR', 'Q', 'W']
STILL_NAMES = {'10': 'T', 'CL-empty': 'CL_empty'}


def put(src, dst):
    # Windows refuses to overwrite some existing files in place; remove first.
    if os.path.exists(dst):
        os.remove(dst)
    shutil.copy2(src, dst)


def copy_spine(src_dir, name, dst_dir):
    os.makedirs(dst_dir, exist_ok=True)
    put(os.path.join(src_dir, name + '.json'), os.path.join(dst_dir, name + '.json'))
    atlas = open(os.path.join(src_dir, name + '.atlas.txt'), encoding='utf-8').read()
    open(os.path.join(dst_dir, name + '.atlas'), 'w', encoding='utf-8', newline='\n').write(atlas)
    for page in [line.strip() for line in atlas.splitlines() if line.strip().endswith('.png')]:
        put(os.path.join(src_dir, page), os.path.join(dst_dir, page))


def recolour(img, metal):
    """Gold coin -> silver or bronze. Dark outline and white sparkles keep their look."""
    a = np.asarray(img.convert('RGBA')).astype(np.float32) / 255
    rgb, alpha = a[..., :3], a[..., 3:]
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    if metal == 'silver':
        tone = np.stack([lum * 0.93 + 0.10, lum * 0.97 + 0.11, lum * 1.03 + 0.13], -1)
    else:  # bronze
        tone = np.stack([lum * 1.02 + 0.06, lum * 0.66 + 0.03, lum * 0.40 + 0.02], -1)
    # only the saturated gold areas change; the brown outline shifts with them, whites stay white
    w = np.clip(sat * 1.6, 0, 1)[..., None]
    out = np.clip(rgb * (1 - w) + tone * w, 0, 1)
    return Image.fromarray((np.concatenate([out, alpha], -1) * 255).round().astype(np.uint8), 'RGBA')


def build_logo():
    """logo/text.png over logo/board.png (the leaf bush), on the title_art canvas the game already lays out."""
    canvas, box, max_h = 1408, (196, 391, 1212, 968), 660
    art = Image.open(os.path.join(PACK, 'logo', 'board.png')).convert('RGBA')
    art.alpha_composite(Image.open(os.path.join(PACK, 'logo', 'text.png')).convert('RGBA'))
    art = art.crop(art.getbbox())
    s = min((box[2] - box[0]) / art.width, max_h / art.height)
    art = art.resize((round(art.width * s), round(art.height * s)), Image.LANCZOS)
    out = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    out.alpha_composite(art, (round((box[0] + box[2]) / 2 - art.width / 2), round((box[1] + box[3]) / 2 - art.height / 2)))
    dst = os.path.join(STILLS, 'title_art_kcart.png')
    if os.path.exists(dst):
        os.remove(dst)
    out.save(dst, optimize=True)


def main():
    build_logo()
    for s in SYMBOLS:
        copy_spine(os.path.join(PACK, 'symbols', s), s, os.path.join(SPINES, 'kcSymbols', s))
        still = os.path.join(PACK, 'symbols', 'PNGs', s + '.png')
        put(still, os.path.join(STILLS, STILL_NAMES.get(s, s) + '.png'))
    for metal, key in (('silver', 'CS'), ('bronze', 'CB')):
        dst = os.path.join(SPINES, 'kcSymbols', key)
        copy_spine(os.path.join(PACK, 'symbols', 'CG'), 'CG', dst)
        recolour(Image.open(os.path.join(dst, 'CG.png')), metal).save(os.path.join(dst, 'CG.png'))
        recolour(Image.open(os.path.join(PACK, 'symbols', 'PNGs', 'CG.png')), metal).save(os.path.join(STILLS, key + '.png'))
    copy_spine(os.path.join(PACK, 'frame'), 'reel_border', os.path.join(SPINES, 'kcFrame'))
    copy_spine(os.path.join(PACK, 'win'), 'win', os.path.join(SPINES, 'kcWin'))
    put(os.path.join(PACK, 'frame', 'reel_board.png'), os.path.join(ASSETS, 'sprites', 'reelFrame', 'board.png'))
    print('imported', len(SYMBOLS), 'symbols, silver + bronze coins, frame border, win banners')


if __name__ == '__main__':
    main()
