# Kong Club sound effects plan

Written Nov 26 2026 from the Maia's Mysteries session's notes on how it built and reviewed its sounds. Nothing here is generated yet. Ryan approves the plan first.

## Rules (from what Ryan told the Maia session)

1. Every sound effect is under 1 second, unless Ryan says otherwise for one sound.
2. A sound matches what is on screen: its hit lands when the animation's hit lands.
3. One fixed set for everyone. No in-game sound picker.
4. No rips from other games. The Gaia's Grotto placeholders come out as each real sound goes in.
5. Once Ryan says a sound is good it is locked and never changed again.
6. Nothing that loops for anticipation, and the tumble pop never rises in pitch.
7. Nothing that reads as generic AI.

## How each sound gets made

1. **Time the animation first.** For each moment, measure from the code and a recording: how long it lasts and when its hit lands.
2. **Write the recipe before generating.** One line per sound in `sound-src/recipe.json`: id, group, loudness tier, length, hit or swell, source, trim, gain, fade, and a note on why. A `locked` list sits in the same file and the build refuses to overwrite those.
3. **Generate 3 or 4 takes per sound**, not 10. ElevenLabs sound generation, with one shared Kong Club style line on every prompt (to be agreed, e.g. "sunny cartoon jungle, wooden and bamboo percussion, playful monkey slot game, clean, punchy, no music, no voice").
4. **Measure every take** (where the hit lands, real length, bright or dull) and drop the ones that don't fit the animation before Ryan hears them. Picking by file name is what failed in Maia.
5. **Build**: trim to length, 6 ms fade in, curved fade out, 60 Hz low cut, set the peak level by tier, pack into the sprite.
6. **Review**: a lab page with one card per moment (what happens on screen, 3 or 4 play buttons, a pick button, "copy my picks"). After the first set is in the game, review by playing and recording, and change only the sounds Ryan names.

Loudness tiers (peak): click -14 dB, tick -16, soft -12, pop -9, win -7, feature -5, big -1.

## Mixing rules to add to the game

- The same sound cannot retrigger within 70 ms (45 ms for reel stops), so 20 coins don't play 20 clips at once.
- At most 8 sounds at a time; the oldest one is dropped when full.
- A sound is faded out in 0.12 s when its moment ends early.
- The spin click plays only on a real button press, never on autoplay or free spins.
- Rising pitch is allowed for scatters landing, bar steps and coins collecting. Not for the tumble pop.
- Anticipation is one short sound per waiting column, a step higher each time, not a loop.
- The win sound is chosen by win size; 20x and up gets the big-win sound instead.
- Turbo uses the same sounds. Short files and the retrigger gap handle it.

## The sound list

**Batch 1: every spin (must-have, 14 sounds)**
- Button tap
- Spin press
- Old board falls away
- Reel stop (6, one per column)
- Scatter (toucan) lands, rising per toucan
- Anticipation step
- Win connects
- Tumble puff (matches the new puff animation)
- Refill lands
- Win end, 4 sizes (under 1x, 1 to 3x, 3 to 10x, 10 to 20x)

**Batch 2: the coin round and the bar (must-have, 9 sounds)**
- Bar step, rising per step
- Bar full
- Bar miss
- Coin appears
- Coin flips
- Clover multiplies
- Multiplier chip lands on a coin
- Pot lands
- Numbers collect to the centre, rising per coin

**Batch 3: bonuses and big wins (must-have, 12 sounds)**
- Bonus triggered
- Bonus intro
- Press to continue
- Extra free spins
- Bonus upgrade (See to Hear, Hear to Speak)
- Mystery roll tick
- Mystery roll lands
- Big win
- Win tier up
- Max win
- Total win
- Win screen closes

**Batch 4: nice-to-have (about 12 sounds)**
- Bet up and bet down
- Ante slider
- Menu open and close
- Mode on and off (Ante, Feature Spin, Trifecta)
- Buy confirm
- Turbo toggle
- Autoplay start and stop
- Popups (notice, error)
- Mascot reactions
- Vine anticipation rustle

Not planned: intro sounds before the first click (browsers block them) and looping count-up sounds.

## Order of work

1. Ryan approves this plan and the style line.
2. Add the mixing rules and any missing sound hooks to the game (no new audio yet).
3. Time the animations for Batch 1, write the recipe, generate 3 or 4 takes each, build the lab page.
4. Ryan picks. Picks go into the game and are locked.
5. Repeat for Batches 2, 3 and 4.

## Decisions (Ryan, Nov 26 2026)

- Source: ElevenLabs only. No Fantasy Game Bundle sounds.
- Style line: wood and bamboo jungle (wooden knocks, bamboo, marimba-like notes, playful and punchy).
- Length: every sound effect under 1 second, no exceptions unless he names one.
- Review: lab page first, 3 or 4 takes per sound; picks go into the game and are locked.

## Batch 1 result (Ryan, Nov 26 2026)

- Locked: Column lands (take 2, hollow log knock) and Tumble puff (take 2, dusty poof). Both are in the sprite; see `sound-src/recipe.json`.
- The other 11 cards were rejected: fake or AI sounding, wrong kind of sound, too musical, weak or messy.
- What worked: plain single hits. New takes are lower and fuller, one clean hit, no melodies.
- Column lands does NOT rise in pitch per column. Rising per toucan and per anticipation column is still fine.
- The toucan landing needs its own strong special hit, not a chime or a squawk.
- Buttons (button tap, spin press and similar) keep the sounds they have now. No new button sounds.
- Retry goes 3 cards at a time (Toucan lands, Win connects, Refill lands first); the rest follow once the direction is right.
- Round 1 takes are kept in `sound-src/lab/round1/`.
