/**
 * VA9 (Nov 19, law): "I don't know how I feel about the anticipation spins, you didn't really
 * add an effect ... like with Maia's Mysteries, effect previews I can click on ... on a
 * separate dev panel." Ryan picks the anticipation look from the dev panel; the pick is kept
 * per browser until a final one is locked in as the default.
 */
export type AnticipationStyle = 'vines' | 'bandit' | 'goldBeam' | 'spotlight' | 'embers' | 'rings' | 'classic';

export const ANTICIPATION_STYLES: Array<{ id: AnticipationStyle; label: string; blurb: string }> = [
	// VA11/VA12 (Nov 22, law): copy Le Bandit. Its tease has no glow at all: the waiting columns
	// fill one symbol at a time (see SPIN_OPTIONS_ANTICIPATED). The older looks stay for comparing.
	// VA14 (Nov 27 2026, Ryan: "these vines need to go, we need to redo that"): the VA13
	// "Vines light up" look is out of the list. Spotlight stands in until a new own look is agreed.
	{ id: 'bandit', label: 'Le Bandit (no glow)', blurb: 'No overlay. Waiting reels fill one symbol at a time.' },
	{ id: 'goldBeam', label: 'Gold beam', blurb: 'Light column on the waiting reel, rising sparkles.' },
	{ id: 'spotlight', label: 'Spotlight', blurb: 'Rest of the board dims, the waiting reel glows.' },
	{ id: 'embers', label: 'Embers', blurb: 'Warm column with embers rising off the bottom.' },
	{ id: 'rings', label: 'Shock rings', blurb: 'Gold rings pulse out of every waiting cell.' },
	{ id: 'classic', label: 'Classic (old)', blurb: 'The thin gold cell outlines it had before.' },
];

export const DEFAULT_ANTICIPATION_STYLE: AnticipationStyle = 'spotlight';
// New key (Nov 27) so an old saved pick (the vines) doesn't hide the new default.
const STORAGE_KEY = 'kc-anticipation-style-4';

const readStored = (): AnticipationStyle => {
	try {
		const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
		if (raw && ANTICIPATION_STYLES.some((style) => style.id === raw)) {
			return raw as AnticipationStyle;
		}
	} catch {
		// Storage blocked: fall back to the default.
	}
	return DEFAULT_ANTICIPATION_STYLE;
};

export const stateAnticipationFx = $state({
	style: readStored(),
	/** Dev panel preview: reels shown as anticipating until this time (performance.now()). */
	previewUntil: 0,
	previewReels: [] as number[],
	/** Look shown by the dev panel preview (does not change the look in use). */
	previewStyle: readStored(),
});

export const setAnticipationStyle = (style: AnticipationStyle) => {
	stateAnticipationFx.style = style;
	try {
		globalThis.localStorage?.setItem(STORAGE_KEY, style);
	} catch {
		// Storage blocked: the pick lasts for this page only.
	}
};

/** Show the chosen look on the last two reels for a few seconds, no spin needed. */
export const previewAnticipationStyle = (style: AnticipationStyle, ms = 3200) => {
	stateAnticipationFx.previewStyle = style;
	stateAnticipationFx.previewReels = [4, 5];
	stateAnticipationFx.previewUntil = performance.now() + ms;
};
