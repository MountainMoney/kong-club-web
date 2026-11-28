/**
 * Ryan, Nov 21 2026: new AI bonus menu cards and intro heroes (Codex, kc-art-gen/), 2 versions
 * each. The version is switchable from the dev panel so he can compare them in the real menu.
 * `?cardset=1|2|old` overrides the saved pick. 'old' brings back the jungle backdrops + sprites.
 */
export type CardArtSet = 'old' | '1' | '2';

export const CARD_ART_SETS: CardArtSet[] = ['1', '2', 'old'];
/** Nov 27 2026: set '3' = the same cards redrawn in the artist's Nov 28 art-pack style (new default). */
export type BonusArtSet = CardArtSet | '3';
export const BONUS_ART_SETS: BonusArtSet[] = ['3', '1', '2', 'old'];
const isBonusSet = (value: unknown): value is BonusArtSet =>
	typeof value === 'string' && (BONUS_ART_SETS as string[]).includes(value);
const STORAGE_KEY = 'kc-card-art-2';
const DEFAULT_SET: BonusArtSet = '3';

const isSet = (value: unknown): value is CardArtSet =>
	typeof value === 'string' && (CARD_ART_SETS as string[]).includes(value);

const readInitial = (): BonusArtSet => {
	try {
		const fromUrl = new URLSearchParams(globalThis.location?.search ?? '').get('cardset');
		if (isBonusSet(fromUrl)) return fromUrl;
		const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
		if (isBonusSet(stored)) return stored;
	} catch {
		// Storage blocked: use the default.
	}
	return DEFAULT_SET;
};

export const stateCardArt = $state({ set: readInitial() });

export const setCardArt = (set: BonusArtSet) => {
	stateCardArt.set = set;
	try {
		globalThis.localStorage?.setItem(STORAGE_KEY, set);
	} catch {
		// Storage blocked: the pick lasts for this page only.
	}
};

/** Asset key of a generated card backdrop (picture + frame baked in). */
export const genCardKey = (set: '1' | '2' | '3', cut: 'Desktop' | 'Mobile' | 'Confirm', theme: string) =>
	`kcGen${set}Card${cut}${theme}`;

/** Asset key of a generated intro hero (tier 1 See, 2 Hear, 3 Speak). */
export const genIntroKey = (set: '1' | '2' | '3', tier: number) =>
	`kcGen${set}Intro${['See', 'Hear', 'Speak'][tier - 1] ?? 'See'}`;

/**
 * Ryan, Nov 21 2026: title-screen cards (Coins, Max Win, Mystery) redrawn so the picture bursts out
 * over the top like Penguin Club / Gaia's Grotto. 2 versions. The intro only plays on load, so the
 * dev panel saves the pick and reloads. `?introset=1|2|old` overrides it.
 */
// Ryan, Nov 21: neither version, keep the old cards until new art assets arrive (new key drops old picks).
const INTRO_STORAGE_KEY = 'kc-intro-card-art-4';

const readIntroInitial = (): BonusArtSet => {
	try {
		const fromUrl = new URLSearchParams(globalThis.location?.search ?? '').get('introset');
		if (isBonusSet(fromUrl)) return fromUrl;
		const stored = globalThis.localStorage?.getItem(INTRO_STORAGE_KEY);
		if (isBonusSet(stored)) return stored;
	} catch {
		// Storage blocked: use the default.
	}
	// VA13 (Nov 22): set N = new border N with the round-2 version-1 art.
	// Nov 27: set 3 = frame and art in the artist's style (default).
	return '3';
};

export const stateIntroCardArt = $state({ set: readIntroInitial() });

export const setIntroCardArt = (set: BonusArtSet) => {
	stateIntroCardArt.set = set;
	try {
		globalThis.localStorage?.setItem(INTRO_STORAGE_KEY, set);
		const url = new URL(globalThis.location.href);
		url.searchParams.delete('introset');
		globalThis.location.replace(url.toString());
	} catch {
		// Storage blocked: the pick lasts for this page only.
	}
};

/**
 * VA13 (Nov 22 2026): two more picks for Ryan to compare in the game.
 * Logo: 'old' = Monkey Mayhem, '1' / '2' = the new Kong Club logos. Loaded at start, so a change reloads.
 * Puff: the win puff animation. 'old' = the code-drawn puff, '1' / '2' = the AI frame strips.
 */
const pick = (key: string, param: string, fallback: CardArtSet) => {
	const read = (): CardArtSet => {
		try {
			const fromUrl = new URLSearchParams(globalThis.location?.search ?? '').get(param);
			if (isSet(fromUrl)) return fromUrl;
			const stored = globalThis.localStorage?.getItem(key);
			if (isSet(stored)) return stored;
		} catch {
			// Storage blocked: use the default.
		}
		return fallback;
	};
	const save = (set: CardArtSet) => {
		try {
			globalThis.localStorage?.setItem(key, set);
		} catch {
			// Storage blocked: the pick lasts for this page only.
		}
	};
	return { read, save };
};

/** Nov 28 2026: 'art' = the artist's Kong Club logo (default). The others stay for comparison. */
export type LogoSet = CardArtSet | 'art';
export const LOGO_SETS: LogoSet[] = ['art', ...CARD_ART_SETS];
const LOGO_KEY = 'kc-logo-art-2';
const readLogo = (): LogoSet => {
	try {
		const fromUrl = new URLSearchParams(globalThis.location?.search ?? '').get('logoset');
		if (fromUrl === 'art' || isSet(fromUrl)) return fromUrl;
		const stored = globalThis.localStorage?.getItem(LOGO_KEY);
		if (stored === 'art' || isSet(stored)) return stored;
	} catch {
		// Storage blocked: use the default.
	}
	return 'art';
};
export const stateLogoArt = $state({ set: readLogo() });
export const setLogoArt = (set: LogoSet) => {
	stateLogoArt.set = set;
	try {
		globalThis.localStorage?.setItem(LOGO_KEY, set);
	} catch {
		// Storage blocked: the pick lasts for this page only.
	}
	try {
		globalThis.location.reload();
	} catch {
		// No window: nothing to reload.
	}
};
/** File name of the title logo for the current pick. */
export const logoFile = () =>
	stateLogoArt.set === 'old' ? 'title_art.png' : `title_art_kc${stateLogoArt.set}.png`;

const puffPick = pick('kc-puff-art', 'puffset', '1');
export const statePuffArt = $state({ set: puffPick.read() });
export const setPuffArt = (set: CardArtSet) => {
	statePuffArt.set = set;
	puffPick.save(set);
};

/**
 * Nov 27 2026: backgrounds redrawn in the artist's style, one flat picture per mood
 * (day, sunset for See, midnight for Hear, night party for the top bonus). Any pick but 'old'
 * shows them; 'old' = the layered jungle with the swaying tree and bush spines. `?bgset=1|old`.
 */
// VA14 (Nov 27 2026): the flat new-style picture "is not animated" (the code sway was rejected), so the
// old layered background with its real tree and bush animation is the default again. New key so an
// old saved pick does not hide it.
const bgPick = pick('kc-bg-art-2', 'bgset', 'old');
export const stateBgArt = $state({ set: bgPick.read() });
export const setBgArt = (set: CardArtSet) => {
	stateBgArt.set = set;
	bgPick.save(set);
};
