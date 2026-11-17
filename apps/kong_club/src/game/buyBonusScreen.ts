import { stateMeta } from 'state-shared';

import {
	ANTE_BET_MODE_KEY,
	FEATURE_SPIN_BET_MODE_KEY,
	activeAnteLevel,
	anteCostLabel,
	isActivateBetMode,
} from './betModes';
import config from './config';
import { anteModeKeyFor } from './stateAnte.svelte';
import {
	BUY_BONUS_CARD_GAP,
	BUY_BONUS_CARD_W,
	buyBonusCardHeight,
	buyBonusCardStyleVars,
	buyBonusPortraitConfirmWidth,
	buyBonusPortraitListWidth,
	type BuyBonusCardSizeOpts,
} from './buyBonusScreenLayout';

export {
	BUY_BONUS_BLUR_PX,
	BUY_BONUS_BET_BLOCK_GAP,
	BUY_BONUS_CARD_GAP,
	BUY_BONUS_CARD_PAD,
	BUY_BONUS_CARD_PAD_TOP_EXTRA,
	BUY_BONUS_CARD_RADIUS_PX,
	BUY_BONUS_CARD_W,
	BUY_BONUS_CARD_CONFIRM_W,
	BUY_BONUS_CLOSE_INSET,
	BUY_BONUS_CLOSE_SIZE,
	BUY_BONUS_CLUSTER_MAX_W,
	BUY_BONUS_DESC_H,
	BUY_BONUS_HERO_TROPHY_RATIO,
	BUY_BONUS_IMAGE_H,
	BUY_BONUS_IMAGE_VOL_GAP,
	BUY_BONUS_LIST_ACTION_W,
	BUY_BONUS_LIST_ICON_BOX_H,
	BUY_BONUS_LIST_ICON_BOX_W,
	BUY_BONUS_LIST_ROW_GAP,
	BUY_BONUS_OVERLAY_OPACITY,
	BUY_BONUS_PORTRAIT_CARD_GAP,
	BUY_BONUS_PORTRAIT_CARD_W,
	BUY_BONUS_PORTRAIT_COMPACT_SCALE,
	BUY_BONUS_PORTRAIT_CONFIRM_H_PAD,
	BUY_BONUS_PORTRAIT_CONFIRM_MAX_W,
	BUY_BONUS_PORTRAIT_CONFIRM_MIN_W,
	BUY_BONUS_PORTRAIT_BTN_MIN_H,
	BUY_BONUS_PORTRAIT_SHEET_REF_W,
	BUY_BONUS_REF_H,
	BUY_BONUS_REF_W,
	BUY_BONUS_BODY_COLOR,
	BUY_BONUS_BODY_PX,
	BUY_BONUS_BTN_PX,
	BUY_BONUS_PRICE_PX,
	BUY_BONUS_SECTION_GAP,
	BUY_BONUS_TITLE_PX,
	buyBonusCardHeight,
	buyBonusCardStyleVars,
	buyBonusPortraitConfirmWidth,
	buyBonusPortraitListWidth,
	type BuyBonusCardSizeOpts,
} from './buyBonusScreenLayout';

export type BuyBonusIconLayout =
	| { kind: 'composite' }
	| { kind: 'scatter'; count: number }
	| { kind: 'ante' }
	| { kind: 'featureSpin' }
	| { kind: 'summitSpin' }
	| { kind: 'mysteryBonus' };

export type BuyBonusCardDef = {
	mode: string;
	title: string;
	description: string;
	imageSrc: string;
	iconLayout: BuyBonusIconLayout;
	volatility: string;
	buttonColor: string;
};

/**
 * Weighted standard deviation of payout, in base-bet multiples, from the
 * 96.3% publish LUTs (math-publish lookUpTable_<mode>_0.csv, Nov 11 2026 refit;
 * weighted over the lookup weights, payout / 100).
 * Bands: Low < 50, Medium < 200, High < 1000, Very High >= 1000.
 */
const MEASURED_PAYOUT_STD: Record<string, number> = {
	ante_2: 67.4,
	ante_3: 119.22,
	ante_5: 85.36,
	ante_10: 108.67,
	feature_spin: 236.61,
	peak_spin: 1278.58,
	bonus_see: 238.64,
	bonus_hear: 544.38,
	bonus_mystery: 1369.94,
};

export const volatilityLabelFromStd = (std: number): string => {
	if (std < 50) return 'Volatility: Low';
	if (std < 200) return 'Volatility: Medium';
	if (std < 1000) return 'Volatility: High';
	return 'Volatility: Very High';
};

export const volatilityForMode = (mode: string): string => {
	// The Ante card shows the volatility of the tier in play.
	const key = mode === ANTE_BET_MODE_KEY ? anteModeKeyFor(activeAnteLevel()) : mode;
	const std = MEASURED_PAYOUT_STD[key];
	if (std == null) return '';
	return volatilityLabelFromStd(std);
};

/** GG-style star row: Low 2, Medium 3, High 4, Very High 5. */
export const volatilityStarCount = (label: string) => {
	if (/very high/i.test(label)) return 5;
	if (/high/i.test(label)) return 4;
	if (/medium/i.test(label)) return 3;
	return 2;
};

export const volatilityCaps = (label: string) =>
	`${label
		.replace(/^volatility:\s*/i, '')
		.trim()
		.toUpperCase()} VOLATILITY`;

export const BUY_BONUS_CARDS: BuyBonusCardDef[] = [
	{
		mode: ANTE_BET_MODE_KEY,
		title: 'ANTE',
		description: `Ante. Pick a tier to raise the bonus chance, from ${anteCostLabel(2)} to ${anteCostLabel(10)} bet. The bar fills at 10.`,
		imageSrc: '/assets/sprites/monkeySymbols/ST.png',
		iconLayout: { kind: 'ante' },
		volatility: volatilityForMode(ANTE_BET_MODE_KEY),
		buttonColor: '#FFE14A',
	},
	{
		mode: 'feature_spin',
		title: 'FEATURE SPIN',
		description: `Each spin costs ${config.betModes.feature_spin.cost}× bet and lands at least one connection. It cannot trigger a bonus.`,
		imageSrc: '/assets/sprites/monkeySymbols/CG.png',
		iconLayout: { kind: 'featureSpin' },
		volatility: volatilityForMode('feature_spin'),
		buttonColor: '#7DFF6A',
	},
	{
		mode: 'peak_spin',
		title: 'TRIFECTA SPIN',
		description: `Each spin costs ${config.betModes.peak_spin.cost}× bet. Half the boards are dead and pay nothing. A live board turns every tile into coins and plays one coin game. It cannot trigger a bonus.`,
		imageSrc: '/assets/sprites/monkeySymbols/CG.png',
		iconLayout: { kind: 'summitSpin' },
		volatility: volatilityForMode('peak_spin'),
		buttonColor: '#FFD500',
	},
	{
		mode: 'bonus_see',
		title: 'SEE NO EVIL',
		description: `Buy the See No Evil bonus for ${config.betModes.bonus_see.cost}× bet. 3 scatters. The board clears, then 10 free spins.`,
		imageSrc: '/assets/sprites/monkeySymbols/ST.png',
		iconLayout: { kind: 'scatter', count: 3 },
		volatility: volatilityForMode('bonus_see'),
		buttonColor: '#5EE7FF',
	},
	{
		mode: 'bonus_hear',
		title: 'HEAR NO EVIL',
		description: `Buy the Hear No Evil bonus for ${config.betModes.bonus_hear.cost}× bet. 4 scatters. The board stays, then 10 free spins.`,
		imageSrc: '/assets/sprites/monkeySymbols/ST.png',
		iconLayout: { kind: 'scatter', count: 4 },
		volatility: volatilityForMode('bonus_hear'),
		buttonColor: '#FF8A3D',
	},
	{
		mode: 'bonus_mystery',
		title: 'MYSTERY BONUS',
		description: `Buy Mystery Bonus for ${config.betModes.bonus_mystery.cost}× bet. Guaranteed bonus: 47% See No Evil, 43% Hear No Evil, 10% Speak No Evil.`,
		imageSrc: '/assets/sprites/monkeySymbols/ST.png',
		iconLayout: { kind: 'scatter', count: 5 },
		volatility: volatilityForMode('bonus_mystery'),
		buttonColor: '#FF5AD1',
	},
];

export const BUY_BONUS_GRID_COLS = 3;
export const BUY_BONUS_GROUP_W =
	BUY_BONUS_CARD_W * BUY_BONUS_GRID_COLS + BUY_BONUS_CARD_GAP * (BUY_BONUS_GRID_COLS - 1);
export const BUY_BONUS_GROUP_H =
	(buyBonusCardHeight(BUY_BONUS_CARD_W, { showDescription: false }) ?? 0) * 2 + BUY_BONUS_CARD_GAP;

export const buyBonusCardByMode = (mode: string) => BUY_BONUS_CARDS.find((c) => c.mode === mode);

export const buyBonusModeCostMultiplier = (mode: string) =>
	stateMeta.betModeMeta?.[mode]?.costMultiplier ?? 1;

export { isActivateBetMode };

/** Feature and TRIFECTA stay on. See, Hear, and Gamble are scatter buys. */
export const buyBonusCardActionKind = (mode: string): 'buy' | 'activate' => {
	if (mode === 'bonus_mystery') return 'buy';
	return isActivateBetMode(mode) ? 'activate' : 'buy';
};

export const BUY_BONUS_MENU_PREFETCH = [
	'/assets/sprites/monkeySymbols/ST.png',
	'/assets/sprites/monkeySymbols/CL.png',
	'/assets/sprites/monkeySymbols/XM_red.png',
	'/assets/sprites/monkeySymbols/CG.png',
	'/assets/sprites/monkeySymbols/CB.png',
	'/assets/sprites/monkeySymbols/CS.png',
] as const;
