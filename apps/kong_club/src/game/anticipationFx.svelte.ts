/**
 * VA9 (Nov 19, law): "I don't know how I feel about the anticipation spins, you didn't really
 * add an effect ... like with Maia's Mysteries, effect previews I can click on ... on a
 * separate dev panel." Ryan picks the anticipation look from the dev panel; the pick is kept
 * per browser until a final one is locked in as the default.
 */
export type AnticipationStyle =
	| 'vines' | 'bandit' | 'goldBeam' | 'spotlight' | 'embers' | 'rings' | 'classic';

export const ANTICIPATION_STYLES: Array<{ id: AnticipationStyle; label: string; blurb: string }> = [
	// VA14 (Nov 28 2026). Ryan: "these vines need to go, we need to redo that"; shown three plain
	// options in real play he picked "Nothing extra". The other two options and the dev-panel
	// picker are removed. This is the only look: no overlay, the waiting reels land one symbol
	// at a time.
	{ id: 'bandit', label: 'Nothing extra', blurb: 'No effect. The waiting reels land one symbol at a time.' },
];

export const DEFAULT_ANTICIPATION_STYLE: AnticipationStyle = 'bandit';
// New key (Nov 27) so an old saved pick (the vines) doesn't hide the new default.
const STORAGE_KEY = 'kc-anticipation-style-6';

// The look is fixed now; an old saved pick from the picker is ignored.
const readStored = (): AnticipationStyle => DEFAULT_ANTICIPATION_STYLE;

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
