# Kong Club art prompts (VA7, Nov 17 2026)

Generate these and drop the PNGs (transparent background) into `apps/kong_club/art-incoming/`, using the file names below. I'll size, export and wire them in.

To keep every piece in the same style as the current Monkey Mayhem logo, attach `static/assets/monkey/ui/title_art.png` to each prompt as a style reference.

Rules for every prompt:
- Transparent background.
- No extra text beyond what's quoted.
- No watermark or signature.
- Clean, thick, dark-brown outlines.
- Flat cel shading with one highlight band. No airbrushed gradients, no glossy 3D render look, no random sparkles.
- The letters must be spelled exactly as written.

---

## 1. Title logo: `kong_club_logo.png` (2500 x 974)

> Game title logo that reads exactly "KONG CLUB", on two lines: "KONG" big on top and "CLUB" smaller underneath, centred. Use the same lettering as the attached reference logo: chunky, rounded, slightly bouncy cartoon letters, each glyph tilted a few degrees in alternating directions. Fill the letters with saturated red and a thin inner yellow-gold rim, give them a thick dark-brown outline, and add a short brown 3D extrusion going down and to the right. Put a small gold star inside the "O" of KONG, like the star in the reference. Behind the letters, add a loose cluster of big jungle leaves (monstera and banana) in two greens with dark outlines, peeking out at the top corners and the bottom. Perch one toucan on top of the "G". Transparent background, 2500x974, logo centred with about 4% padding.

## 2. "25,000x" in the title font: `maxwin_25000x.png` (1200 x 420)

> The text "25,000x" in the same chunky bouncy cartoon lettering as the attached Kong Club logo. The digits get a gold-to-orange fill, a thick dark-brown outline and the same short brown extrusion down-right. Add a small white highlight band across the top of each glyph. No other elements. Transparent background, 1200x420, text centred.

## 3. Intro cards: less AI, same theme

Each card has three layers. Generate each layer separately at the exact size given.

Look for all of them:
- Hand-made jungle signboards, built from wooden planks with visible nails and wood grain.
- A few vines and two or three leaves only. Not overgrown.
- No glowing particles, no lens flare, no extra props.
- Colours: warm brown wood, muted greens and gold accents.
- Every card has the same frame shape and plank layout, so the three read as a set.

| File | Size | What it shows |
|---|---|---|
| `card_coins_posts.png` | 556 x 760 | Empty wooden signboard on two posts. The upper panel is a dark recessed board for the picture; the lower panel is a dark plank board for text. A few vines wrap the left post. |
| `card_coins_sign.png` | 394 x 262 | A neat pile of 6 to 8 gold coins with a couple of silver and bronze ones mixed in, drawn in the game's flat outlined style. No glow. |
| `card_maxwin_posts.png` | 554 x 760 | The same signboard. The top edge gets a slightly larger header plank with a small carved monkey face in the centre. |
| `card_maxwin_sign.png` | 394 x 262 | An open treasure chest of gold coins with one banana bunch resting on top, in the flat outlined style. No gems. |
| `card_mystery_posts.png` | 555 x 760 | The same signboard, with a couple of vines draped over the right post. |
| `card_mystery_sign.png` | 394 x 262 | A brown burlap sack tied with rope, a big yellow "?" stitched on it and two gold coins spilling out of the top. |

The card captions ("COINS", "MAX WIN 25,000x", "MYSTERY") stay as text layers. "25,000x" on the Max Win card will use `maxwin_25000x.png` from prompt 2.
