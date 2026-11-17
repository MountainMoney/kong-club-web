import { stateBet, stateMeta, type BetModeMeta } from 'state-shared';

import config from './config';
import { eventEmitter } from './eventEmitter';
import {
	ANTE_LEVELS,
	anteCost,
	anteLevelFromModeKey,
	anteModeKeyFor,
	isAnteLevel,
	stateAnte,
	statePublishedCosts,
	type AnteLevel,
} from './stateAnte.svelte';

const assets = {
	icon: '',
	volatility: '',
	button: '',
	dialogImage: '',
	dialogVolatility: '',
};

function modeEntry(
	key: string,
	opts: {
		type: 'default' | 'activate' | 'buy';
		costMultiplier: number;
		title: string;
		button: string;
		parent?: string;
		description?: string;
	},
): [string, BetModeMeta[string]] {
	return [
		key,
		{
			mode: key,
			costMultiplier: opts.costMultiplier,
			type: opts.type,
			parent: opts.parent ?? '',
			children: '',
			maxWin: config.betModes.base.max_win,
			assets,
			text: {
				title: opts.title,
				dialog: opts.description ?? opts.title,
				button: opts.button,
				tickerIdle: opts.title,
				tickerSpin: opts.title,
				betAmountLabel: 'Cost',
				...(opts.description ? { description: opts.description } : {}),
			},
		},
	];
}

export const FOOTBALL_DEFAULT_BET_MODE_KEY = 'base';
/**
 * The tiered Ante toggle's card / offer id. It is not a math mode: the tiers are `ante_2`,
 * `ante_3`, `ante_5`, `ante_10` (see stateAnte.svelte.ts). `isAnteBetMode` matches any tier.
 */
export const ANTE_BET_MODE_KEY = 'ante';
export const FEATURE_SPIN_BET_MODE_KEY = 'feature_spin';
export const PEAK_SPIN_BET_MODE_KEY = 'peak_spin';
/**
 * Math publish key. Player-facing name stays Mystery Bonus.
 * Published as `bonus_pick` through math pr7-963; that key is aliased below.
 */
export const GAMBLE_BET_MODE_KEY = 'bonus_mystery';
/** Legacy math / RGS key for Mystery Bonus. Old books, resumes and replay links still use it. */
export const LEGACY_GAMBLE_BET_MODE_KEY = 'bonus_pick';
/** Player-facing name. Math / RGS key stays `peak_spin`. */
export const SUMMIT_SPIN_LABEL = 'TRIFECTA';
export const SUMMIT_SPIN_TITLE = 'TRIFECTA SPIN';
export const SPEAK_NO_EVIL_TITLE = 'Speak No Evil';

/**
 * Idle bar length before a book event arrives.
 * Base and every Ante tier fill at 10. Bonuses fill at 5.
 * A book's own `progressFill.threshold` still wins during playback.
 */
export const PROGRESS_THRESHOLD_BASE = 10;
export const PROGRESS_THRESHOLD_ANTE = 10;
export const PROGRESS_THRESHOLD_FEATURE = 10;
/** Trifecta: one connection plays the coin game. The bar teases, then hits or dumps. */
export const PROGRESS_THRESHOLD_PEAK = 1;
export const PROGRESS_THRESHOLD_SEE = 5;
export const PROGRESS_THRESHOLD_BONUS = 5;

export const formatCostMultiplier = (cost: number) => {
	const rounded = Math.round(cost * 10000) / 10000;
	if (Number.isInteger(rounded)) return `${rounded}`;
	return rounded.toFixed(4).replace(/\.?0+$/, '');
};

/** Toolbar / buy-screen cost label for the selected Ante tier (matches math cost). */
export const anteCostLabel = (level: AnteLevel = stateAnte.level) =>
	`${formatCostMultiplier(anteCost(level))}×`;

/**
 * Persists across spins until the player toggles another one on, or off. Only one at a time:
 * an Ante tier, Feature Spin and Trifecta exclude each other.
 */
export const ACTIVATE_BET_MODE_KEYS = [
	...ANTE_LEVELS.map(anteModeKeyFor),
	FEATURE_SPIN_BET_MODE_KEY,
	PEAK_SPIN_BET_MODE_KEY,
] as const;

export type ActivateBetModeKey = (typeof ACTIVATE_BET_MODE_KEYS)[number];

/** One-shot purchased bonuses — reset to base after the round completes. */
export const ONE_SHOT_BUY_MODE_KEYS = ['bonus_see', 'bonus_hear', GAMBLE_BET_MODE_KEY] as const;

export type OneShotBuyModeKey = (typeof ONE_SHOT_BUY_MODE_KEYS)[number];

/**
 * Retired modes (Extra Chance base_ante, Hunt hunt_2..6, Risky Mystery bonus_risky) still show up in
 * old resumes and replay links. They land on the nearest current mode by price. A plain `ante` /
 * `hunt` alias means "the picked tier" and is resolved in normalizeLegacyBetModeKey.
 */
const BET_MODE_ALIASES: Record<string, string> = {
	base_ante: anteModeKeyFor(2),
	extra_chance: anteModeKeyFor(2),
	extrachance: anteModeKeyFor(2),
	baseante: anteModeKeyFor(2),
	hunt_2: anteModeKeyFor(2),
	hunt_3: anteModeKeyFor(3),
	hunt_4: anteModeKeyFor(3),
	hunt_5: anteModeKeyFor(5),
	hunt_6: anteModeKeyFor(10),
	bonus_hunt_2: anteModeKeyFor(2),
	bonus_hunt_3: anteModeKeyFor(3),
	bonus_hunt_4: anteModeKeyFor(3),
	bonus_hunt_5: anteModeKeyFor(5),
	bonus_hunt_6: anteModeKeyFor(10),
	bonus_gamble: GAMBLE_BET_MODE_KEY,
	[LEGACY_GAMBLE_BET_MODE_KEY]: GAMBLE_BET_MODE_KEY,
	gamble: GAMBLE_BET_MODE_KEY,
	mystery: GAMBLE_BET_MODE_KEY,
	mystery_bonus: GAMBLE_BET_MODE_KEY,
	bonusmystery: GAMBLE_BET_MODE_KEY,
	bonus_risky: GAMBLE_BET_MODE_KEY,
	crazy_mystery_bonus: GAMBLE_BET_MODE_KEY,
	risky_mystery: GAMBLE_BET_MODE_KEY,
	risky_mystery_bonus: GAMBLE_BET_MODE_KEY,
	bonus_risky_mystery: GAMBLE_BET_MODE_KEY,
};


/**
 * Book-file keys to try for a canonical mode, newest first. Mystery falls back to
 * `bonus_pick` so builds that still ship pr7-963 books keep loading.
 */
export function mathBookKeysForMode(key: string): string[] {
	const canonical = normalizeLegacyBetModeKey(key);
	if (canonical === GAMBLE_BET_MODE_KEY) return [GAMBLE_BET_MODE_KEY, LEGACY_GAMBLE_BET_MODE_KEY];
	return [canonical];
}

export function normalizeLegacyBetModeKey(key: string): string {
	const trimmed = (key ?? '').trim();
	if (!trimmed) return FOOTBALL_DEFAULT_BET_MODE_KEY;

	const upper = trimmed.toUpperCase();
	if (upper === 'BASE') return FOOTBALL_DEFAULT_BET_MODE_KEY;

	const lower = trimmed.toLowerCase();
	const picked = anteModeKeyFor(stateAnte.level);
	const aliased =
		lower === 'ante' || lower === 'hunt' || lower === 'hunt_spin' || lower === 'hunt_spins' || lower === 'bonus_hunt'
			? picked
			: (BET_MODE_ALIASES[lower] ?? lower);
	const canonicalKeys = [
		FOOTBALL_DEFAULT_BET_MODE_KEY,
		...ACTIVATE_BET_MODE_KEYS,
		...ONE_SHOT_BUY_MODE_KEYS,
	] as const;

	for (const canonical of canonicalKeys) {
		if (canonical === aliased || canonical.toUpperCase() === aliased.toUpperCase()) {
			return canonical;
		}
	}

	if (stateMeta.betModeMeta?.[aliased]) return aliased;

	return FOOTBALL_DEFAULT_BET_MODE_KEY;
}

const betModeMetaForKey = (key: string) => {
	const normalized = normalizeLegacyBetModeKey(key);
	return stateMeta.betModeMeta?.[normalized];
};

export const isActivateBetMode = (mode: string): mode is ActivateBetModeKey =>
	(ACTIVATE_BET_MODE_KEYS as readonly string[]).includes(normalizeLegacyBetModeKey(mode) as ActivateBetModeKey);

export const isOneShotBuyBetMode = (key: string): key is OneShotBuyModeKey =>
	(ONE_SHOT_BUY_MODE_KEYS as readonly string[]).includes(
		normalizeLegacyBetModeKey(key) as OneShotBuyModeKey,
	);

/**
 * See / Hear synthesize a scatter land, so the actor must not pre-spin.
 * Mystery also skips it: its reveal handler owns the spin and the book already contains the real board.
 */
export const shouldSkipActorPreSpin = (key: string = stateBet.activeBetModeKey) =>
	isOneShotBuyBetMode(key);

/** Mystery plays the book's own reveal. Do not synthesize a second scatter land. */
export const isGambleBuyBetMode = (key: string) =>
	normalizeLegacyBetModeKey(key) === GAMBLE_BET_MODE_KEY;

/** True for any Ante tier (ante_2 / ante_3 / ante_5 / ante_10). */
export const isAnteBetMode = (key: string) =>
	anteLevelFromModeKey(normalizeLegacyBetModeKey(key)) != null;

/** The tier in play: the active Ante mode's, else the picker's current stop. */
export const activeAnteLevel = (): AnteLevel => {
	const fromMode = anteLevelFromModeKey(normalizeLegacyBetModeKey(stateBet.activeBetModeKey));
	return fromMode ?? stateAnte.level;
};

export const isFeatureSpinBetMode = (key: string) =>
	normalizeLegacyBetModeKey(key) === FEATURE_SPIN_BET_MODE_KEY;

export const isPeakSpinBetMode = (key: string) =>
	normalizeLegacyBetModeKey(key) === PEAK_SPIN_BET_MODE_KEY;

/** Feature / PEAK sit on the last coin board until the next spin (Le Bandit). */
export const isHeldFeatureBoardMode = (key: string) =>
	isFeatureSpinBetMode(key) || isPeakSpinBetMode(key);

export const isToggleFeatureBetMode = (key: string): key is ActivateBetModeKey =>
	isActivateBetMode(key);

/** @deprecated Use isOneShotBuyBetMode — kept for call sites that gate one-shot buys. */
export const isBuyFeatureBetMode = (key: string): key is OneShotBuyModeKey =>
	isOneShotBuyBetMode(key);

export const activateModeCostMultiplier = (mode: ActivateBetModeKey | string) => {
	const normalized = normalizeLegacyBetModeKey(mode);
	const meta = betModeMetaForKey(normalized);
	if (meta?.costMultiplier) return meta.costMultiplier;
	if (normalized === FEATURE_SPIN_BET_MODE_KEY) return config.betModes.feature_spin.cost;
	if (normalized === PEAK_SPIN_BET_MODE_KEY) return config.betModes.peak_spin.cost;
	if (normalized === GAMBLE_BET_MODE_KEY) return config.betModes.bonus_mystery.cost;
	const anteLevel = anteLevelFromModeKey(normalized);
	if (anteLevel) return anteCost(anteLevel);
	return 1;
};

export const activateModeCost = (mode: ActivateBetModeKey) =>
	stateBet.betAmount * activateModeCostMultiplier(mode);

/** True when the current denomination can cover the activate-mode spin cost. */
export const canAffordActivateMode = (mode: ActivateBetModeKey) => {
	const cost = activateModeCost(mode);
	return stateBet.betAmount > 0 && cost > 0 && cost <= stateBet.balanceAmount;
};

/** True when a candidate denomination can cover the activate-mode spin cost. */
export const canAffordActivateModeAtBet = (mode: ActivateBetModeKey, betAmount: number) => {
	const mult = activateModeCostMultiplier(mode);
	const cost = betAmount * mult;
	return betAmount > 0 && cost > 0 && cost <= stateBet.balanceAmount;
};

/** Drop activate toggles when balance or denomination no longer covers their cost. */
export const syncActivateModeToBalance = () => {
	if (
		isToggleFeatureBetMode(stateBet.activeBetModeKey) &&
		!canAffordActivateMode(stateBet.activeBetModeKey)
	) {
		stateBet.activeBetModeKey = FOOTBALL_DEFAULT_BET_MODE_KEY;
		notifyBetModeMusic(FOOTBALL_DEFAULT_BET_MODE_KEY);
	}
};

/** Return to base when a buy-bonus entry is aborted before the wager starts. */
export const abortBuyBonusEntry = () => {
	stateBet.activeBetModeKey = FOOTBALL_DEFAULT_BET_MODE_KEY;
};

export const buyModeCostMultiplier = (mode: string) => {
	const normalized = normalizeLegacyBetModeKey(mode);
	const meta = betModeMetaForKey(normalized);
	if (meta?.costMultiplier) return meta.costMultiplier;
	if (normalized === 'bonus_see') return config.betModes.bonus_see.cost;
	if (normalized === 'bonus_hear') return config.betModes.bonus_hear.cost;
	if (normalized === 'bonus_mystery') return config.betModes.bonus_mystery.cost;
	return 1;
};

export const oneShotBuyModeCost = (mode: OneShotBuyModeKey) =>
	stateBet.betAmount * buyModeCostMultiplier(mode);

/** See, Hear and Mystery reset to base. An Ante tier, Feature and Trifecta stay on. */
export const resetActiveBetModeAfterBuyFeature = () => {
	if (isOneShotBuyBetMode(stateBet.activeBetModeKey)) {
		stateBet.activeBetModeKey = FOOTBALL_DEFAULT_BET_MODE_KEY;
	}
};

const syncProgressBarForActiveMode = (mode: string) => {
	const normalized = normalizeLegacyBetModeKey(mode);
	const threshold = isAnteBetMode(normalized) ? PROGRESS_THRESHOLD_ANTE : PROGRESS_THRESHOLD_BASE;
	if (normalized === FEATURE_SPIN_BET_MODE_KEY) {
		eventEmitter.broadcast({
			type: 'monkeyProgressUpdate',
			payload: {
				index: 0,
				type: 'progressFill',
				value: PROGRESS_THRESHOLD_FEATURE,
				threshold: PROGRESS_THRESHOLD_FEATURE,
				mode: FEATURE_SPIN_BET_MODE_KEY,
				activationCount: 0,
			},
		});
		return;
	}
	if (normalized === PEAK_SPIN_BET_MODE_KEY) {
		eventEmitter.broadcast({
			type: 'monkeyProgressUpdate',
			payload: {
				index: 0,
				type: 'progressFill',
				value: 0,
				threshold: PROGRESS_THRESHOLD_PEAK,
				mode: PEAK_SPIN_BET_MODE_KEY,
				activationCount: 0,
			},
		});
		return;
	}
	eventEmitter.broadcast({
		type: 'monkeyProgressUpdate',
		payload: {
			index: 0,
			type: 'progressFill',
			value: 0,
			threshold,
			mode: normalized,
			activationCount: 0,
		},
	});
};

const notifyBetModeMusic = (betModeKey: string) => {
	eventEmitter.broadcast({ type: 'soundBetMode', betModeKey });
};

export const activateToggleBetMode = (mode: ActivateBetModeKey) => {
	if (!canAffordActivateMode(mode)) return false;
	stateBet.activeBetModeKey = mode;
	const anteLevel = anteLevelFromModeKey(mode);
	if (anteLevel) stateAnte.level = anteLevel;
	syncProgressBarForActiveMode(mode);
	notifyBetModeMusic(mode);
	return true;
};

/** Picker stop. If an Ante tier is already the active toggle, the cost changes with the stop. */
export const setAnteLevel = (level: number) => {
	if (!isAnteLevel(level)) return;
	stateAnte.level = level;
	if (isAnteBetMode(stateBet.activeBetModeKey)) {
		activateToggleBetMode(anteModeKeyFor(level));
	}
};

export const deactivateToggleBetModes = () => {
	if (isToggleFeatureBetMode(stateBet.activeBetModeKey)) {
		stateBet.activeBetModeKey = FOOTBALL_DEFAULT_BET_MODE_KEY;
		syncProgressBarForActiveMode(FOOTBALL_DEFAULT_BET_MODE_KEY);
		notifyBetModeMusic(FOOTBALL_DEFAULT_BET_MODE_KEY);
	}
};

/** Assign active bet mode after normalizing legacy / uppercase RGS keys. */
export const setActiveBetModeKey = (key: string) => {
	const normalized = normalizeLegacyBetModeKey(key);
	stateBet.activeBetModeKey = normalized;
	const anteLevel = anteLevelFromModeKey(normalized);
	if (anteLevel) stateAnte.level = anteLevel;
};

/** Normalize active bet mode + betToResume.mode before resume playback or cost lookup. */
export const normalizeResumeBetState = () => {
	const betToResume = stateBet.betToResume;
	if (betToResume?.mode) {
		const normalizedMode = normalizeLegacyBetModeKey(betToResume.mode);
		setActiveBetModeKey(normalizedMode);
		if (betToResume.mode !== normalizedMode) {
			stateBet.betToResume = { ...betToResume, mode: normalizedMode };
		}
	} else {
		setActiveBetModeKey(stateBet.activeBetModeKey);
	}
	syncActivateModeToBalance();
};

/** Normalize auth + resume bet mode fields once bet mode meta is registered. */
export const normalizeAuthResumeBetState = () => {
	normalizeResumeBetState();
};

let kongClubBetModesInitialized = false;

export function initKongClubBetModes() {
	if (!kongClubBetModesInitialized) {
		const meta: BetModeMeta = Object.fromEntries([
			modeEntry('base', { type: 'default', costMultiplier: 1, title: 'Base', button: 'Base' }),
			...ANTE_LEVELS.map((level) => {
				const cost = anteCost(level);
				return modeEntry(anteModeKeyFor(level), {
					type: 'activate',
					costMultiplier: cost,
					title: `Ante (${formatCostMultiplier(cost)}×)`,
					button: 'Ante',
					parent: 'base',
					description: `Raises the bonus odds for ${formatCostMultiplier(cost)}× bet. The bar fills at 10, same as base.`,
				});
			}),
			modeEntry('feature_spin', {
				type: 'activate',
				costMultiplier: config.betModes.feature_spin.cost,
				title: `Feature Spin (${formatCostMultiplier(config.betModes.feature_spin.cost)}×)`,
				button: 'Feature',
				parent: 'base',
				description: `Each spin costs ${formatCostMultiplier(config.betModes.feature_spin.cost)}× bet and lands at least one connection. It cannot trigger a bonus.`,
			}),
			modeEntry('peak_spin', {
				type: 'activate',
				costMultiplier: config.betModes.peak_spin.cost,
				title: `${SUMMIT_SPIN_TITLE} (${formatCostMultiplier(config.betModes.peak_spin.cost)}×)`,
				button: SUMMIT_SPIN_LABEL,
				parent: 'base',
				description: `Each spin costs ${formatCostMultiplier(config.betModes.peak_spin.cost)}× bet. Half of the boards are dead and pay nothing. On a live board every tile turns into gold and silver coins and plays one coin game. It cannot trigger a bonus.`,
			}),
			modeEntry('bonus_see', {
				type: 'buy',
				costMultiplier: config.betModes.bonus_see.cost,
				title: `See No Evil (${formatCostMultiplier(config.betModes.bonus_see.cost)}×)`,
				button: 'Buy',
			}),
			modeEntry('bonus_hear', {
				type: 'buy',
				costMultiplier: config.betModes.bonus_hear.cost,
				title: `Hear No Evil (${formatCostMultiplier(config.betModes.bonus_hear.cost)}×)`,
				button: 'Buy',
			}),
			modeEntry('bonus_mystery', {
				type: 'buy',
				costMultiplier: config.betModes.bonus_mystery.cost,
				title: `Mystery Bonus (${formatCostMultiplier(config.betModes.bonus_mystery.cost)}×)`,
				button: 'Buy',
				description: `Guaranteed bonus for ${formatCostMultiplier(config.betModes.bonus_mystery.cost)}× bet. 47% See No Evil, 43% Hear No Evil, 10% ${SPEAK_NO_EVIL_TITLE}.`,
			}),
		]);
		stateMeta.betModeMeta = meta;
		kongClubBetModesInitialized = true;
	}

	normalizeAuthResumeBetState();
	syncActivateModeToBalance();
	void refreshPublishedModeCosts();
}

/** Published math costs override config when `publish_files/mode_costs.json` is present. */
export async function refreshPublishedModeCosts() {
	try {
		const response = await fetch(`/__math/costs?t=${Date.now()}`);
		if (!response.ok) return;
		const costs = (await response.json()) as Record<string, number>;
		let changed = false;
		for (const [key, cost] of Object.entries(costs)) {
			if (typeof cost !== 'number' || !Number.isFinite(cost) || cost <= 0) continue;
			const normalized = normalizeLegacyBetModeKey(key);
			const mode = config.betModes[normalized as keyof typeof config.betModes];
			if (!mode) continue;
			mode.cost = cost;
			const meta = stateMeta.betModeMeta?.[normalized];
			if (meta) {
				meta.costMultiplier = cost;
				meta.text.title = meta.text.title.replace(/\([^)]*×\)/, `(${formatCostMultiplier(cost)}×)`);
			}
			changed = true;
		}
		if (changed) statePublishedCosts.revision += 1;
	} catch {
		/* Config prices stay in place until math publishes mode_costs.json. */
	}
}
