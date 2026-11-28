import config from './config';

/**
 * The tiered Ante: ONE toggle with a level picker (Ryan, 2026-11-11). Each tier is its own math
 * bet mode (`ante_N`, replacing the old base_ante / hunt_N modes) with its own books and lookup
 * table. This table is the one place the tiers live on the web: swap a row and refit the math
 * (math game_criteria.ANTE_TIERS must hold the same numbers).
 *
 *   level   price multiple of the bet (config.betModes[ante_N].cost, resynced from publish)
 *   odds    flat multiplier on the base See / Hear / Speak No Evil trigger odds (all three alike)
 *   oneIn   resulting any-bonus odds, 1 in N spins (base is 1 in ~340), from the refit design
 *
 * Every tier returns exactly 96.3%.
 */
export const ANTE_TIERS = [
	// Nov 19 refit (math study): base any-bonus is about 1 in 340 now.
	{ level: 2, odds: 2.8, oneIn: 119 },
	{ level: 3, odds: 4.6, oneIn: 73 },
	{ level: 5, odds: 8.0, oneIn: 42 },
	{ level: 10, odds: 16.9, oneIn: 20 },
] as const;

export type AnteTier = (typeof ANTE_TIERS)[number];
export type AnteLevel = AnteTier['level'];

/** Picker stops, in order. The cost of each stop is `config.betModes[ante_N].cost`. */
export const ANTE_LEVELS = ANTE_TIERS.map((tier) => tier.level) as readonly AnteLevel[];

export const stateAnte = $state({ level: ANTE_TIERS[0].level as AnteLevel });

/** Bumped when `/__math/costs` replaces config prices so the buy menu redraws. */
export const statePublishedCosts = $state({ revision: 0 });

export const isAnteLevel = (level: number): level is AnteLevel =>
	(ANTE_LEVELS as readonly number[]).includes(level);

export const anteModeKeyFor = (level: AnteLevel) => `ante_${level}` as const;

export const anteLevelFromModeKey = (key: string): AnteLevel | null => {
	const match = /^ante_(\d+)$/.exec(key);
	if (!match) return null;
	const level = Number(match[1]);
	return isAnteLevel(level) ? level : null;
};

export const anteTierFor = (level: AnteLevel): AnteTier =>
	ANTE_TIERS.find((tier) => tier.level === level) ?? ANTE_TIERS[0];

/** Price multiple of a tier. */
export const anteCost = (level: AnteLevel) => config.betModes[anteModeKeyFor(level)].cost;

/** "1 in N" bonus odds of a tier. */
export const anteOneInLine = (level: AnteLevel) => `1 in ${anteTierFor(level).oneIn}`;

export const anteOddsLine = (level: AnteLevel) => {
	const tier = anteTierFor(level);
	return `Ante ${anteCost(level)}×: Multiplies the chance of triggering See No Evil, Hear No Evil and Speak No Evil by ${tier.odds}×. A bonus lands about 1 in ${tier.oneIn} spins.`;
};

/** Rules-screen sentence: every tier's price, odds multiplier and "1 in N". Read from the tier table. */
export const anteTiersSentence = (social = false) => {
	const join = (parts: (string | number)[]) => parts.join(' / ');
	const costs = join(ANTE_TIERS.map((tier) => `${anteCost(tier.level)}×`));
	const odds = join(ANTE_TIERS.map((tier) => `${tier.odds}×`));
	const oneIn = join(ANTE_TIERS.map((tier) => tier.oneIn));
	return `Ante is one toggle with ${ANTE_TIERS.length} tiers at ${costs} ${social ? 'play amount' : 'bet'}. Each tier multiplies the chance of every bonus (See, Hear and Speak No Evil) by ${odds}, so a bonus lands about 1 in ${oneIn} ${social ? 'plays' : 'spins'} (about 1 in 340 without Ante). A higher tier costs more and brings bonuses sooner.`;
};
