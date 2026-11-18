import { SYMBOL_SIZE } from './constants';

/** Prize amounts and coin/MULTI faces. Single Regular face — do not fake-bold. */
export const PRIZE_NUMBER_FONT = 'Lilita One';
export const PRIZE_NUMBER_WEIGHT = '400' as const;
/**
 * VA8 (Nov 17): Ryan picked Titan One for the numbers in the coin game (coins, pots, the
 * flying collect numbers). Win amounts elsewhere stay on Lilita One. Single Regular face.
 */
export const COIN_FACE_FONT = 'Titan One';

/** In-game 500 face is 30px on a CG sprite of SYMBOL_SIZE × 0.8. */
export const GOLD_COIN_3CHAR_FONT_PX = 30;
export const GOLD_COIN_SPRITE_RATIO = 0.8;
export const GOLD_COIN_3CHAR_FONT_RATIO =
	GOLD_COIN_3CHAR_FONT_PX / (SYMBOL_SIZE * GOLD_COIN_SPRITE_RATIO);
