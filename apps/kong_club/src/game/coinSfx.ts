import { eventEmitter } from './eventEmitter';
import type { SoundEffectName } from './sound';

/**
 * VA2 (Nov 17): named hooks for the coin game sounds. The audio will be generated later
 * (ElevenLabs). Until then every hook maps to null and plays nothing. To wire a sound: add it
 * to the sound sprite + `SoundEffectName`, then put its name here.
 */
export type CoinSfx = 'flip' | 'land' | 'collect';

export const COIN_SFX: Record<CoinSfx, SoundEffectName | null> = {
	/** A coin starts its entrance over a tile. */
	flip: null,
	/** A coin's value appears. */
	land: null,
	/** Coins fly into the pot. */
	collect: null,
};

export const playCoinSfx = (kind: CoinSfx) => {
	const name = COIN_SFX[kind];
	if (!name) return;
	eventEmitter.broadcast({ type: 'soundOnce', name });
};
