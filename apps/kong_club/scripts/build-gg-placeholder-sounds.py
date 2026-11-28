# VA11 (Nov 22 2026): Ryan asked for Gaia's Grotto sound effects as PLACEHOLDERS until Kong Club has its own.
# Source: sound-src/gg-placeholder/sounds.{json,m4a} (pulled from the live Gaia's Grotto build, with his OK).
# Rebuilds static/assets/audio/sounds.{json,ogg,m4a,mp3,ac3}: every Kong Club key keeps its name, the mapped
# ones play a Gaia's Grotto clip, the rest (music, win-tier music) keep their old audio.
# The old sprite is kept in sound-src/sprite-backup-pre-gg/. Usage: python -I scripts/build-gg-placeholder-sounds.py
import hashlib
import json
import os
import shutil
import subprocess
import tempfile

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
AUDIO = os.path.join(APP, 'static', 'assets', 'audio')
GG = os.path.join(APP, 'sound-src', 'gg-placeholder')
BACKUP = os.path.join(APP, 'sound-src', 'sprite-backup-pre-gg')
GAP_MS = 500

MAP = {
    'sfx_anticipation': 'sfx_anticipation',
    'sfx_anticipation_start': 'sfx_anticipation',
    'sfx_btn_general': 'sfx_click',
    'sfx_mystery_tick': 'sfx_click',
    'sfx_btn_spin': 'sfx_spin_start',
    'sfx_symbols_landing': 'sfx_reel_stop',
    'sfx_royals_landing': 'sfx_reel_stop',
    'sfx_scatter_reveal': 'sfx_scatter_land',
    'sfx_mystery_land': 'sfx_scatter_land',
    'sfx_scatter_win': 'sfx_bonus_intro',
    'sfx_scatter_win_v2': 'sfx_bonus_intro',
    'sfx_superfreespin': 'sfx_bonus_intro',
    'jng_intro_fs': 'sfx_bonus_intro',
    'sfx_wild_explode': 'sfx_dynamite_blast',
    'sfx_winlevel_small': 'sfx_win_line',
    'sfx_winlevel_nice': 'sfx_win_line',
    'sfx_winlevel_standard': 'sfx_win_line',
    'sfx_winlevel_substantial': 'sfx_win_jingle',
    'sfx_youwon_panel': 'sfx_win_screen',
    'sfx_winlevel_end': 'sfx_win_screen',
    'sfx_coin_appear': 'sfx_dig_strike',
    'sfx_coin_flip': 'sfx_dig_strike',
    'sfx_bar_step': 'sfx_dig_strike',
    'sfx_coin_collect': 'sfx_bucket_pour',
    'sfx_pot_land': 'sfx_boulder_crash',
    'sfx_clover_boost': 'sfx_dig_break',
    'sfx_multiplier_landing': 'sfx_dig_break',
    'sfx_multiplier_up': 'sfx_dig_break',
    'sfx_multiplier_update': 'sfx_dig_break',
    'sfx_multiplier_win': 'sfx_win_jingle',
    'sfx_multiplier_explosion_a': 'sfx_dynamite_blast',
    'sfx_multiplier_explosion_b': 'sfx_dynamite_blast',
    'sfx_multiplier_explosion_c': 'sfx_dynamite_blast',
}
for i in range(1, 6):
    MAP[f'sfx_reel_stop_{i}'] = 'sfx_reel_stop'
    MAP[f'sfx_scatter_stop_{i}'] = 'sfx_scatter_land'
    MAP[f'tumble_win_{i}'] = 'sfx_tumble_break'


def run(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], check=True)


def main():
    os.makedirs(BACKUP, exist_ok=True)
    for name in os.listdir(AUDIO):
        if name.startswith('sounds.') and not os.path.exists(os.path.join(BACKUP, name)):
            shutil.copy2(os.path.join(AUDIO, name), os.path.join(BACKUP, name))
    kc = json.load(open(os.path.join(BACKUP, 'sounds.json')))
    gg = json.load(open(os.path.join(GG, 'sounds.json')))
    tmp = tempfile.mkdtemp(prefix='kcsnd')
    kc_wav, gg_wav = os.path.join(tmp, 'kc.wav'), os.path.join(tmp, 'gg.wav')
    run('-i', os.path.join(BACKUP, 'sounds.m4a'), '-ar', '44100', '-ac', '2', kc_wav)
    run('-i', os.path.join(GG, 'sounds.m4a'), '-ar', '44100', '-ac', '2', gg_wav)
    # Kong Club's own approved sounds (sound-src/recipe.json) replace the placeholder on their keys.
    src_dir = os.path.join(APP, 'sound-src')
    recipe = json.load(open(os.path.join(src_dir, 'recipe.json'), encoding='utf-8'))
    own = {}
    for sid, s in recipe['sounds'].items():
        path = os.path.join(src_dir, s['file'])
        digest = hashlib.sha256(open(path, 'rb').read()).hexdigest()
        if sid in recipe['locked'] and recipe['locked'][sid] != digest:
            raise SystemExit(f'{sid} is locked and its file changed. Restore {s["file"]}; locked sounds are never edited.')
        wav = os.path.join(tmp, f'own_{sid}.wav')
        run('-i', path, '-ar', '44100', '-ac', '2', wav)
        ms = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav],
                                  capture_output=True, text=True, check=True).stdout) * 1000
        for key in s['keys']:
            own[key] = (wav, (0.0, ms))
    sprite, parts, at = {}, [], 0.0
    for i, (key, entry) in enumerate(kc['sprite'].items()):
        src, (start, dur) = own[key] if key in own else (gg_wav, gg['sprite'][MAP[key]][:2]) if key in MAP else (kc_wav, entry[:2])
        clip = os.path.join(tmp, f'{i:03d}.wav')
        run('-ss', f'{start / 1000:.3f}', '-t', f'{dur / 1000:.3f}', '-i', src,
            '-af', f'apad=pad_dur={GAP_MS / 1000}', '-ar', '44100', '-ac', '2', clip)
        parts.append(clip)
        sprite[key] = [round(at, 3), round(dur, 3)] + ([True] if len(entry) > 2 and entry[2] and key not in MAP else [])
        at += dur + GAP_MS
    listing = os.path.join(tmp, 'list.txt')
    open(listing, 'w').write(''.join(f"file '{p.replace(os.sep, '/')}'\n" for p in parts))
    full = os.path.join(tmp, 'full.wav')
    run('-f', 'concat', '-safe', '0', '-i', listing, '-c', 'copy', full)
    run('-i', full, '-c:a', 'libvorbis', '-q:a', '4', os.path.join(AUDIO, 'sounds.ogg'))
    run('-i', full, '-c:a', 'aac', '-b:a', '128k', os.path.join(AUDIO, 'sounds.m4a'))
    run('-i', full, '-c:a', 'libmp3lame', '-b:a', '128k', os.path.join(AUDIO, 'sounds.mp3'))
    run('-i', full, '-c:a', 'ac3', '-b:a', '160k', os.path.join(AUDIO, 'sounds.ac3'))
    kc['sprite'] = sprite
    json.dump(kc, open(os.path.join(AUDIO, 'sounds.json'), 'w'), indent='\t')
    shutil.rmtree(tmp, ignore_errors=True)
    print('built', len(sprite), 'keys;', len(own), 'own;', sum(1 for k in sprite if k in MAP and k not in own),
          'from Gaia placeholder;', round(at / 1000), 's')


if __name__ == '__main__':
    main()
