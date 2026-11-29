/**
 * Pacing for cluster connect → tile rank → poof → refill.
 * VA11 (Nov 22 2026, law): "the pacing of this entire game is completely off", it moved too fast.
 * Values below are measured from Ryan's Le Bandit recording at 10 fps: a win pops in ~0.25 s and
 * holds with its amount ~0.7 s, the symbols puff away over ~0.45 s, then the tumble drops.
 * (Before: pop 93, hold 213, poof 127, ack 420, about 3x faster than Le Bandit.)
 */
export const CLUSTER_TILE_RANK_MS = 220;
/** Hold so the player can read the connection before clear (Le Bandit beat). */
export const CLUSTER_CONNECTION_ACK_MS = 700;
/** One inhale (scale breathe) on connected cells before poof — no overlay. */
export const CLUSTER_CONNECT_MOTION_MS = 400;
export const CLUSTER_CONNECT_SCALE_PEAK = 1.07;
export const CLUSTER_PRE_POOF_MS = 120;
export const CLUSTER_TUMBLE_DROP_MS = 220;
/** Fall time per cell — longer drops keep moving after short ones land. */
export const CLUSTER_TUMBLE_MS_PER_CELL = 140;
export const CLUSTER_TUMBLE_MIN_MS = 107;
export const CLUSTER_TUMBLE_BOUNCE_MS = 87;
export const CLUSTER_TUMBLE_BOUNCE_RATIO = 0.12;
/** Beat after on-board survivors land, before top refill drops in. */
export const CLUSTER_TUMBLE_INCOMING_PAUSE_MS = 220;
export const CLUSTER_TUMBLE_REEL_STAGGER_MS = 55;
export const CLUSTER_POOF_MS = 420;
export const CLUSTER_EXPLODE_MAX_MS = CLUSTER_POOF_MS + 33;
export const CLUSTER_LAND_MAX_MS = 140;
export const CLUSTER_WIN_POP_MS = 250;
export const CLUSTER_WIN_HOLD_MS = 700;
export const CLUSTER_WIN_FADE_MS = 180;
/** Wait until the previous $ floater is gone so two connections don’t stack. */
export const CLUSTER_CONNECT_STAGGER_MS = CLUSTER_WIN_POP_MS + CLUSTER_WIN_HOLD_MS;
/**
 * Pauses taken from Maia's pacing guide (docs/pacing-guide.md, sent Nov 22 2026 at Ryan's
 * request: Kong Club was "way too fast overall" and should pause at the right moments).
 * Each is [normal, turbo floor]: speed modes shorten the hold but never remove it.
 */
/** Bonus triggered: the scatters animate and the board holds before the intro starts. */
export const BONUS_TRIGGER_HOLD_MS = [1250, 750] as const;
/** "+N FREE SPINS" stays up this long before play goes on. */
// VA15: the banner takes 1.76 s (open 200, in 300, hold 800, out 280, close 180); play waits for it.
export const EXTRA_SPINS_HOLD_MS = [1760, 900] as const;
/** A breath between free spins, slower than the base game's rhythm on purpose. */
export const BETWEEN_FREE_SPINS_MS = [450, 200] as const;

/** Hard ceiling so a hung tween/spine cannot lock tumbleAnimating forever. */
export const CLUSTER_TUMBLE_SEQUENCE_MAX_MS = 6000;
