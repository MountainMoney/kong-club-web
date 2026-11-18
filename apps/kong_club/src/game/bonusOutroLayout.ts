import { REF_H, REF_W } from './layoutScene';
import type { LayoutMode } from './responsiveManager';

/** Total win banner width on bonus-end screen (1920 design px) — matches Football Fiesta. */
export const BONUS_OUTRO_TOTAL_WIN_W = 1100;

/** Win amount typography (1920 design px). */
export const BONUS_OUTRO_AMOUNT_SIZE = 210;

/** Gap from bottom of TOTAL WIN art to top of win amount. */
export const BONUS_OUTRO_LABEL_AMOUNT_GAP = 36;

/** Vertical nudge for TOTAL WIN art (1920 design px). */
export const BONUS_OUTRO_LABEL_Y_OFFSET = 40;

/** Win amount vertical nudge — keeps label + amount balanced (1920 design px). */
export const BONUS_OUTRO_AMOUNT_Y_OFFSET = 24;

export const BONUS_OUTRO_PLAYFIELD_FADE_MS = 450;
export const BONUS_OUTRO_OVERLAY_FADE_MS = 400;
export const BONUS_OUTRO_LABEL_BOUNCE_MS = 580;
/** Pause after TOTAL WIN art lands before showing the amount. */
export const BONUS_OUTRO_LABEL_HOLD_MS = 450;

export type BonusOutroLayout = {
	/** Container X — center of main. */
	x: number;
	/** Container Y — 0; children use absolute main Ys (FF desktop pattern). */
	y: number;
	/** Display width for TOTAL WIN art. */
	totalWinW: number;
	/** Win amount font size (px in main space). */
	amountSize: number;
	/** Amount center Y relative to container. */
	amountY: number;
	/** TOTAL WIN art bottom-center Y relative to container. */
	labelBottomY: number;
};

/**
 * Football Fiesta TOTAL WIN proportions, mapped into the active main layout.
 * Design authored at 1920×1080 (`BONUS_OUTRO_*` constants), scaled by main/REF.
 */
export const bonusOutroLayoutForMain = (
	main: { width: number; height: number },
	_mode?: LayoutMode,
): BonusOutroLayout => {
	const w = Math.max(1, main.width);
	const h = Math.max(1, main.height);
	const s = Math.min(w / REF_W, h / REF_H);

	const amountSize = Math.round(BONUS_OUTRO_AMOUNT_SIZE * s);
	const gap = Math.round(BONUS_OUTRO_LABEL_AMOUNT_GAP * s);
	const labelYOff = Math.round(BONUS_OUTRO_LABEL_Y_OFFSET * s);
	const amountYOff = Math.round(BONUS_OUTRO_AMOUNT_Y_OFFSET * s);
	const amountHalfH = Math.ceil(amountSize * 0.55);
	const midY = Math.round(h * 0.5);
	// VA7 (Nov 17): TOTAL WIN clipped off the top. The label art is 1894x649; keep its top
	// (with the 1.1 bounce overshoot) at least 3% of the height below the top edge.
	const totalWinW = Math.round(BONUS_OUTRO_TOTAL_WIN_W * s);
	const labelH = totalWinW * (649 / 1894) * 1.1;
	const minLabelBottom = Math.round(labelH + h * 0.03);

	return {
		x: Math.round(w * 0.5),
		y: 0,
		totalWinW,
		amountSize,
		amountY: Math.max(midY + amountYOff, minLabelBottom - labelYOff + gap + amountHalfH),
		labelBottomY: Math.max(midY - amountHalfH - gap + labelYOff, minLabelBottom),
	};
};

/** @deprecated Use {@link bonusOutroLayoutForMain}. */
export const bonusOutroLayoutCenter = () =>
	bonusOutroLayoutForMain({ width: REF_W, height: REF_H });
