import config, { PEAK_LIT_MAX, PEAK_SUMMIT_MIN_X, PEAK_SUMMIT_ONE_IN } from '../config';
import {
	ANTE_BET_MODE_KEY,
	FEATURE_SPIN_BET_MODE_KEY,
	GAMBLE_BET_MODE_KEY,
	PEAK_SPIN_BET_MODE_KEY,
	SPEAK_NO_EVIL_TITLE,
	activeAnteLevel,
	formatCostMultiplier,
} from '../betModes';
import {
	buyBonusCardActionKind,
	volatilityCaps,
	volatilityForMode,
	volatilityStarCount,
} from '../buyBonusScreen';
import { bonusDescriptionCopy, paytableModeLabel, type PaytableModeKey } from '../socialCopy';
import {
	ANTE_LEVELS,
	anteCost,
	anteOddsLine,
	anteOneInLine,
	stateAnte,
	statePublishedCosts,
} from '../stateAnte.svelte';
import { genCardKey, stateCardArt } from '../cardArt.svelte';
import { BONUS_BUY } from './constants';

export type CardCut = 'desktop' | 'wide' | 'mobile' | 'confirm';

type ArtSpot = { dx?: number; dy?: number; scale?: number };

export type BonusOffer = {
	id: string;
	kind: 'activate' | 'buy';
	art: string;
	artSpot?: Partial<Record<CardCut, ArtSpot>>;
	backdrop: Record<CardCut, string>;
	tier: number;
	title: string;
	/** Short line on the confirm card. */
	body: string;
	/** Full explanation under the confirm dialog. */
	detail: string;
	/** Shown where Gaia's Grotto prints its volatility line. */
	volatility: string;
	/** Cost multiplier. Cash price is this times the current bet. */
	price: number;
	/**
	 * The Ante tier picker. Level is 1-based. Labels are the bet multipliers, e.g. 2×.
	 * Caption is the line under the title: the selected tier's price and "1 in N" bonus odds.
	 */
	slider?: { level: number; levels: number; labels: string[]; caption: string };
	lettering?: string;
	prop?: { key: string; spot: Partial<Record<CardCut, ArtSpot>> };
	/** Nov 21: the hero is painted into the backdrop (AI card art), so no art sprite is drawn. */
	artBaked?: boolean;
	/** VA10: shown while the AI backdrop is still loading. */
	fallbackBackdrop?: Record<CardCut, string>;
};

const artScale = BONUS_BUY.artScale;

/** Sprite scale so a texture fits a box. GG art is drawn at `artScale` (2x exports). */
const fit = (width: number, height: number, maxW: number, maxH: number, dy = 0): ArtSpot => ({
	scale: Math.min(maxW / width, maxH / height) / artScale,
	...(dy ? { dy } : {}),
});

// VA2 (Nov 17): the art is bigger and owns the left column (desktop 0-200, mobile 0-200).
const spots = (width: number, height: number): BonusOffer['artSpot'] => ({
	desktop: fit(width, height, 190, 196),
	wide: fit(width, height, 210, 196),
	mobile: fit(width, height, 186, 154),
	confirm: fit(width, height, 240, 150),
});

/**
 * VA1 (Nov 17): every card uses Kong Club's own jungle art (same style, a different scene per
 * card) instead of the GG exports: Ante/Feature day jungle, See sunny, Hear midnight,
 * Trifecta/Mystery the torch-lit Speak scene. Built by scripts/make-card-backdrops.py into kc-cards/.
 */
const backdrop = (name: string): BonusOffer['backdrop'] => {
	const set = stateCardArt.set;
	if (set !== 'old') {
		return {
			desktop: genCardKey(set, 'Desktop', name),
			wide: genCardKey(set, 'Desktop', name),
			mobile: genCardKey(set, 'Mobile', name),
			confirm: genCardKey(set, 'Confirm', name),
		};
	}
	return oldBackdrop(name);
};

const oldBackdrop = (name: string): BonusOffer['backdrop'] => ({
	desktop: `kcCardDesktop${name}`,
	wide: `kcCardDesktop${name}`,
	mobile: `kcCardMobile${name}`,
	confirm: `kcCardConfirm${name}`,
});

const times = (cost: number) => `${formatCostMultiplier(cost)}×`;

type OfferSeed = {
	id: string;
	art: string;
	artSize: { width: number; height: number };
	theme: string;
	title?: string;
	body: string;
	detail: string;
	price: number;
	slider?: BonusOffer['slider'];
};

const anteLabels = () => ANTE_LEVELS.map((level) => times(anteCost(level)));

const offerSeeds = (): OfferSeed[] => {
	const anteLevel = activeAnteLevel();
	const anteIndex = ANTE_LEVELS.indexOf(anteLevel);
	const ante = anteCost(anteLevel);
	const feature = config.betModes.feature_spin.cost;
	const peak = config.betModes.peak_spin.cost;
	const see = config.betModes.bonus_see.cost;
	const hear = config.betModes.bonus_hear.cost;
	const mystery = config.betModes.bonus_mystery.cost;
	return [
		{
			id: ANTE_BET_MODE_KEY,
			// Ryan, Nov 16 2026: the toucan scatter art belongs on See, Hear, Mystery and Trifecta.
			art: 'monkeyMascot',
			artSize: { width: 662, height: 903 },
			theme: 'Lobby',
			title: 'Ante',
			body: `Pick a tier: ${times(anteCost(ANTE_LEVELS[0]))} to ${times(anteCost(ANTE_LEVELS[ANTE_LEVELS.length - 1]))} bet for more bonus chances. Bonus ${anteOneInLine(anteLevel)} spins at ${times(ante)}.`,
			detail: `Stays on until you turn it off. Only one of Ante, Feature Spin and Trifecta can be on. ${anteOddsLine(anteLevel)} The bar fills at 10.`,
			price: ante,
			slider: {
				level: anteIndex + 1,
				levels: ANTE_LEVELS.length,
				labels: anteLabels(),
				caption: `${times(ante)} · BONUS ${anteOneInLine(anteLevel).toUpperCase()}`,
			},
		},
		{
			id: FEATURE_SPIN_BET_MODE_KEY,
			art: 'CG',
			artSize: { width: 983, height: 1024 },
			theme: 'Feature',
			body: 'Every spin lands at least one connection.',
			detail: `Each spin costs ${times(feature)} bet. It is guaranteed to land a connection of any size, or a tumble chain. It cannot trigger a bonus.`,
			price: feature,
		},
		{
			id: PEAK_SPIN_BET_MODE_KEY,
			// VA1: own preview art. Bronze, silver and gold coins: the Trifecta coin board.
			art: 'kcCardTrifectaCoins',
			artSize: { width: 932, height: 701 },
			theme: 'Peak',
			body: 'Half the boards are dead. A live board turns every tile into coins.',
			detail: `Each spin costs ${times(peak)} bet. Half of all boards are dead and pay nothing. On a live board all ${PEAK_LIT_MAX} tiles turn into gold and silver coins, with a pot and clovers among them, and play one coin game. About 1 in ${PEAK_SUMMIT_ONE_IN} spins is a Summit board that pays at least ${PEAK_SUMMIT_MIN_X.toLocaleString('en-US')}×. The most a spin pays is 25,000×. It cannot trigger a bonus.`,
			price: peak,
		},
		{
			id: 'bonus_see',
			art: 'ST',
			artSize: { width: 512, height: 512 },
			theme: 'See',
			body: '3 scatters. The board clears, then 10 free spins.',
			detail: `Buy See No Evil for ${times(see)} bet. 3 scatters. The board clears, then 10 free spins. The bar fills at 5. Ranks reset after each coin game. 4 scatters during See upgrade to Hear No Evil and add 4 spins.`,
			price: see,
		},
		{
			id: 'bonus_hear',
			art: 'ST',
			artSize: { width: 512, height: 512 },
			theme: 'Hear',
			body: '4 scatters. The board stays, then 10 free spins.',
			detail: `Buy Hear No Evil for ${times(hear)} bet. 4 scatters. The board stays, then 10 free spins. Ranks carry. 5 scatters during Hear upgrade to ${SPEAK_NO_EVIL_TITLE} and add 4 spins.`,
			price: hear,
		},
		{
			id: GAMBLE_BET_MODE_KEY,
			// VA1: own preview art and scene (Mystery can land Speak's torch-lit jungle).
			art: 'CL',
			artSize: { width: 512, height: 512 },
			theme: 'Gamble',
			body: `Guaranteed bonus. 47% See, 43% Hear, 10% ${SPEAK_NO_EVIL_TITLE}.`,
			detail: `Buy Mystery Bonus for ${times(mystery)} bet. You always enter a bonus: 47% See No Evil, 43% Hear No Evil, 10% ${SPEAK_NO_EVIL_TITLE}. Direct ${SPEAK_NO_EVIL_TITLE} pays at least 1,000×.`,
			price: mystery,
		},
	];
};

/**
 * VA1 (Nov 17, law): the activates on top (Ante with its tier picker, Feature Spin, Trifecta),
 * the bonus buys on the bottom (See, Hear, Mystery). Only one toggle is on at a time.
 * A row with fewer cards than the grid has columns is centred (see `count` below).
 */
const GRID: { ids: string[]; wide: boolean }[] = [
	{ ids: [ANTE_BET_MODE_KEY, FEATURE_SPIN_BET_MODE_KEY, PEAK_SPIN_BET_MODE_KEY], wide: false },
	{ ids: ['bonus_see', 'bonus_hear', GAMBLE_BET_MODE_KEY], wide: false },
];

export const slotOf = (offer: BonusOffer) => {
	const row = GRID.findIndex((entry) => entry.ids.includes(offer.id));
	const entry = GRID[row];
	return { row, column: entry.ids.indexOf(offer.id), wide: entry.wide, count: entry.ids.length };
};

/** VA2: one rule for every card (art fitted to its column by `spots`), no per-offer shrinks. */
const tuneArt = (_id: string, spot: BonusOffer['artSpot']) => spot;

export const bonusOffers = (): BonusOffer[] => {
	// Re-read when the slider moves or published costs arrive.
	void stateAnte.level;
	void statePublishedCosts.revision;
	return offerSeeds().map((seed) => {
		const measured = volatilityForMode(seed.id);
		const volatility = measured ? volatilityCaps(measured) : '';
		const modeKey = seed.id === ANTE_BET_MODE_KEY ? undefined : (seed.id as PaytableModeKey);
		return {
			id: seed.id,
			kind: seed.id === ANTE_BET_MODE_KEY ? 'activate' : buyBonusCardActionKind(seed.id),
			art: seed.art,
			artSpot: tuneArt(seed.id, spots(seed.artSize.width, seed.artSize.height)),
			backdrop: backdrop(seed.theme),
			artBaked: stateCardArt.set !== 'old',
			fallbackBackdrop: oldBackdrop(seed.theme),
			tier: measured ? volatilityStarCount(measured) : 0,
			title: seed.title ?? (modeKey ? paytableModeLabel(modeKey) : seed.id),
			body: bonusDescriptionCopy(seed.body),
			detail: bonusDescriptionCopy(seed.detail),
			volatility,
			price: seed.price,
			slider: seed.slider,
		};
	});
};

export const stackedOffers = (offers: BonusOffer[]) =>
	[...offers].sort((a, b) => slotOf(a).row - slotOf(b).row || slotOf(a).column - slotOf(b).column);
