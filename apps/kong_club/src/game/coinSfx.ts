import { eventEmitter } from './eventEmitter';
import type { SoundEffectName } from './sound';

/**
 * Coin game sounds (ElevenLabs, Nov 18). VA2 named the hooks; VA8 added appear, pot and clover.
 * A null entry plays nothing.
 */
export type CoinSfx = 'appear' | 'pot' | 'clover' | 'flip' | 'land' | 'collect';

export const COIN_SFX: Record<CoinSfx, SoundEffectName | null> = {
	/** A coin appears face-down in the appear wave. */
	appear: 'sfx_coin_appear',
	/** A pot appears. */
	pot: 'sfx_pot_land',
	/** A clover appears. */
	clover: 'sfx_clover_boost',
	/** A coin starts its flip. */
	flip: 'sfx_coin_flip',
	/** A coin's value appears. The flip sound already covers it. */
	land: null,
	/** Coins fly into the pot. */
	collect: 'sfx_coin_collect',
};

/** Pieces on the same wave diagonal start together; one sound per kind per window is enough. */
const MIN_GAP_MS = 45;
const lastPlayed = new Map<CoinSfx, number>();

export const playCoinSfx = (kind: CoinSfx) => {
	const name = COIN_SFX[kind];
	if (!name) return;
	const now = performance.now();
	if (now - (lastPlayed.get(kind) ?? -Infinity) < MIN_GAP_MS) return;
	lastPlayed.set(kind, now);
	eventEmitter.broadcast({ type: 'soundOnce', name });
};
