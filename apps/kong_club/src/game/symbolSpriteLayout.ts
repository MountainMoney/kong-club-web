import { SYMBOL_SIZE } from './constants';

const V2_CANVAS = { w: 512, h: 512 } as const;

/**
 * Solid painted box on each reel PNG (alpha ≥ 200, so the soft baked shadow of the Nov 28 2026
 * art pack does not count). ST is still the old art, measured at alpha ≥ 16.
 * Layout fits this box into the cell so padding does not shrink the fruit.
 */
const V2_CONTENT_BOX = {
	A: { x: 97, y: 20, w: 339, h: 418 },
	BA: { x: 11, y: 33, w: 474, h: 408 },
	CO: { x: 42, y: 49, w: 442, h: 407 },
	GR: { x: 8, y: 38, w: 513, h: 426 },
	J: { x: 93, y: 47, w: 330, h: 400 },
	K: { x: 97, y: 6, w: 334, h: 452 },
	LE: { x: 19, y: 39, w: 483, h: 396 },
	OR: { x: 53, y: 40, w: 398, h: 405 },
	Q: { x: 96, y: 8, w: 360, h: 442 },
	ST: { x: 8, y: 27, w: 504, h: 457 },
	T: { x: 19, y: 54, w: 475, h: 388 },
	W: { x: 37, y: 36, w: 441, h: 481 },
} as const;

/**
 * Coin disc + face-number lock (Cole 2026-08-24).
 * Lab sliders add on top; production uses these only.
 */
export const COIN_ART = {
	x: 0,
	y: 0,
	scale: 1.1,
	labelX: 0,
	labelY: 0,
} as const;

/** Per digit-count extras on top of `COIN_ART.labelX/Y`. Production stays 0 (disc center). */
export const COIN_FACE_LABEL_BY_DIGITS: Record<1 | 2 | 3 | 4 | 5, { x: number; y: number }> = {
	1: { x: 0, y: 0 },
	2: { x: 0, y: 0 },
	3: { x: 0, y: 0 },
	4: { x: 0, y: 0 },
	5: { x: 0, y: 0 },
};

/** Extra sit for a single-digit face (`1`–`9`). Production stays 0 (disc center). */
export const COIN_FACE_LABEL_BY_CHAR: Record<string, { x: number; y: number }> = {
	'1': { x: 0, y: 0 },
	'2': { x: 0, y: 0 },
	'3': { x: 0, y: 0 },
	'4': { x: 0, y: 0 },
	'5': { x: 0, y: 0 },
	'6': { x: 0, y: 0 },
	'7': { x: 0, y: 0 },
	'8': { x: 0, y: 0 },
	'9': { x: 0, y: 0 },
};

export const coinFaceDigitCount = (label: string): 1 | 2 | 3 | 4 | 5 => {
	const body = label.replace(/[^0-9.]/g, '');
	const n = body.length || 1;
	return Math.min(5, Math.max(1, n)) as 1 | 2 | 3 | 4 | 5;
};

export const coinFaceSingleDigit = (label: string): string | null => {
	if (label.includes('.')) return null;
	const digits = label.replace(/\D/g, '');
	if (digits.length !== 1) return null;
	return digits;
};

export const coinFaceLabelOffset = (label: string) => {
	const extra = COIN_FACE_LABEL_BY_DIGITS[coinFaceDigitCount(label)];
	const glyph = coinFaceSingleDigit(label);
	const byChar = glyph ? (COIN_FACE_LABEL_BY_CHAR[glyph] ?? { x: 0, y: 0 }) : { x: 0, y: 0 };
	return {
		x: COIN_ART.labelX + extra.x + byChar.x,
		y: COIN_ART.labelY + extra.y + byChar.y,
	};
};

/** Opaque disc box (alpha ≥ 16) — pin this center to the cell, not the canvas. */
const COIN_CONTENT_BOX = {
	CB: { x: 84, y: 52, w: 357, h: 380 },
	CS: { x: 84, y: 52, w: 357, h: 380 },
	CG: { x: 84, y: 52, w: 357, h: 380 },
} as const;

/** Native PNG pixel sizes — used only to preserve aspect when fitting the cell. */
export const SYMBOL_NATIVE_PX = {
	A: V2_CANVAS,
	BA: V2_CANVAS,
	CB: V2_CANVAS,
	CG: V2_CANVAS,
	CO: V2_CANVAS,
	CS: V2_CANVAS,
	EXPLODED_W: { w: 1024, h: 1024 },
	GR: { w: 526, h: 518 },
	J: V2_CANVAS,
	K: V2_CANVAS,
	LE: V2_CANVAS,
	MW: { w: 819, h: 1024 },
	OR: V2_CANVAS,
	Q: V2_CANVAS,
	ST: V2_CANVAS,
	T: V2_CANVAS,
	W: { w: 512, h: 563 },
} as const;

type AssetKey = keyof typeof SYMBOL_NATIVE_PX;
type V2Key = keyof typeof V2_CONTENT_BOX;
type CoinKey = keyof typeof COIN_CONTENT_BOX;

const GEOMETRIC_ANCHOR = { x: 0.5, y: 0.5 } as const;

const isV2Key = (key: string): key is V2Key => key in V2_CONTENT_BOX;
const isCoinKey = (key: string): key is CoinKey => key in COIN_CONTENT_BOX;

const layoutFromContentBox = (
	native: { w: number; h: number },
	content: { x: number; y: number; w: number; h: number },
	maxW: number,
	maxH: number,
) => {
	const scale = Math.min(maxW / content.w, maxH / content.h);
	return {
		width: native.w * scale,
		height: native.h * scale,
		anchor: {
			x: (content.x + content.w / 2) / native.w,
			y: (content.y + content.h / 2) / native.h,
		},
	};
};

/**
 * Fit symbol art inside the cell box (no X/Y squash).
 * V2 fruit/letters/scatter: scale so the painted box fills the cell; pin that box's
 * center to the reel cell. Coins: same, using the disc box (not canvas padding).
 */
export const getSymbolSpriteLayout = (
	assetKey: string,
	sizeRatios: { width: number; height: number },
) => {
	const maxW = SYMBOL_SIZE * sizeRatios.width;
	const maxH = SYMBOL_SIZE * sizeRatios.height;
	const native = SYMBOL_NATIVE_PX[assetKey as AssetKey];
	if (!native) {
		return { width: maxW, height: maxH, anchor: { ...GEOMETRIC_ANCHOR } };
	}
	if (isV2Key(assetKey)) {
		return layoutFromContentBox(native, V2_CONTENT_BOX[assetKey], maxW, maxH);
	}
	if (isCoinKey(assetKey)) {
		return layoutFromContentBox(native, COIN_CONTENT_BOX[assetKey], maxW, maxH);
	}
	const scale = Math.min(maxW / native.w, maxH / native.h);
	return {
		width: native.w * scale,
		height: native.h * scale,
		anchor: { ...GEOMETRIC_ANCHOR },
	};
};

/**
 * Placement for a symbol Spine so it sits exactly where its still PNG would.
 * The artist's stills are the same art at the same scale with the Spine origin at the
 * canvas centre, so: same scale as the still, shifted by the still's content-box offset.
 */
export const getSymbolSpineFit = (
	fitKey: string,
	sizeRatios: { width: number; height: number },
) => {
	const native = SYMBOL_NATIVE_PX[fitKey as AssetKey] ?? V2_CANVAS;
	const layout = getSymbolSpriteLayout(fitKey, sizeRatios);
	const scale = layout.width / native.w;
	return {
		scale,
		x: (0.5 - layout.anchor.x) * layout.width,
		y: (0.5 - layout.anchor.y) * layout.height,
	};
};
