import type { LayoutMode } from './responsiveManager';
import { jungleCover } from './backgroundCover';
import { DESIGN_PORTRAIT, UI_BAR, UI_BAR_PORTRAIT } from './ggUi/constants';
import { BOARD_FRAME_INNER, INTRO_LOGO_RENDER_SCALE, UI_ASSET_PIXELS } from './uiAssetSizes';

/** Logical 6×5 grid at 80px cells — scale via `MonkeyBoardLayout.scale`. */
export const MM_BASE_GRID = { w: 480, h: 400 } as const;

/** Board art canvas `board.png` / `border.png` (V2 1564×1194). */
export const MM_BORDER_ASSET = { w: 1564, h: 1194 } as const;

/**
 * First opaque column of vine/frame art (scanned from border.png).
 * Used so the progress bar sits outside the leaves, not on the texture padding.
 */
export const MM_BORDER_VISIBLE_LEFT = 120;

/**
 * Outer vine-frame width vs mainLayout.
 * Board + vines scale — bumped up after centering lock (2026-08).
 */
export const MOCKUP_FRAME_W_RATIO = 0.718;
export const MOCKUP_FRAME_H_RATIO = BOARD_FRAME_INNER.h / BOARD_FRAME_INNER.w;
/** Slightly below center so title clears vines + canvas top. */
export const MOCKUP_BOARD_CENTER_Y_RATIO = 0.50;

const baseFrameSize = () => {
	const { w: innerW, h: innerH } = BOARD_FRAME_INNER;
	return {
		w: MM_BORDER_ASSET.w * (MM_BASE_GRID.w / innerW),
		h: MM_BORDER_ASSET.h * (MM_BASE_GRID.h / innerH),
	};
};

export type MonkeyBoardLayout = {
	x: number;
	y: number;
	width: number;
	height: number;
	scale?: number;
};

export const getScaledBoardRect = (board: MonkeyBoardLayout): MonkeyBoardLayout => {
	const scale = board.scale ?? 1;
	return {
		x: board.x,
		y: board.y,
		width: board.width * scale,
		height: board.height * scale,
		scale,
	};
};

export const getBoardScreenMetrics = (board: MonkeyBoardLayout & { scale?: number }) => {
	const scale = board.scale ?? 1;
	const scaledW = board.width * scale;
	const scaledH = board.height * scale;
	return { scale, scaledW, scaledH, halfW: scaledW / 2, halfH: scaledH / 2 };
};

/** Scale playfield to match reference mockup proportions on mainLayout. */
/** Visible vine-frame rows in `border.png` (alpha bbox): top leaves to bottom leaves. */
const FRAME_VISIBLE_TOP = 73;
const FRAME_VISIBLE_BOTTOM = 1111;
/** GaiaBar box (UI_BAR height 164 + marginBottom 12) at its own canvas scale. */
const BAR_RESERVE_PX = 176;
/** Breathing room (canvas px, at 1080p) above the leaves and between the frame and the bar. */
const FIT_GAP_PX = 10;

/**
 * VA2 (Nov 17): landscape must fit every window (Stake desktop sizes 1920×1080, 1366×768,
 * 1536×864, 1440×900, 1280×720, 2560×1440, ultrawide…). The board used to size from width only,
 * so at 16:9 the leaves and progress bar ran off the top and the bar covered the last row.
 * Returns the [top, bottom] band (main-layout units) the visible frame may use, or null when
 * the caller did not pass a full mainLayout (x / y / scale = canvas centre and fit scale).
 */
const landscapeFitBand = (main: {
	width: number;
	height: number;
	x?: number;
	y?: number;
	scale?: number;
}) => {
	if (main.x == null || main.y == null || !main.scale) return null;
	const canvasW = main.x * 2;
	const canvasH = main.y * 2;
	const barFit = (canvasW * 0.94) / 1280;
	const gap = FIT_GAP_PX * (canvasH / 1080);
	// Same choice as GaiaBar: narrow landscape windows get the compact (two-row) phone bar,
	// pinned to the bottom edge at most `maxShare` of the height.
	const barTop =
		barFit < UI_BAR.compactBelow
			? canvasH -
				(DESIGN_PORTRAIT.height - UI_BAR_PORTRAIT.top) *
					Math.min(
						1,
						canvasW / DESIGN_PORTRAIT.width,
						(canvasH * UI_BAR_PORTRAIT.maxShare) /
							(DESIGN_PORTRAIT.height - UI_BAR_PORTRAIT.top),
					)
			: canvasH - BAR_RESERVE_PX * Math.min(1, barFit, canvasH / 1080);
	const mainTop = main.y - (main.height * main.scale) / 2;
	const toMain = (canvasY: number) => (canvasY - mainTop) / main.scale!;
	// VA7 (Nov 17): the frame sits right on the bar (no gap below the board).
	// The bar art has a transparent top margin, so the frame tucks a little under it.
	return { top: toMain(gap), bottom: toMain(barTop + 14 * (canvasH / 1080)) };
};

// VA14 phone check (Nov 28 2026; Ryan: "Fix both"): the artist's frame is wider than the old one
// (posts, vines and leaves reach about 1.3x the grid), so 0.84 cut its left and right edges off.
const PORTRAIT_GRID_W_RATIO = 0.75;

export const getMonkeyBoardLayout = (
	_layoutType: LayoutMode,
	main: { width: number; height: number; x?: number; y?: number; scale?: number },
): MonkeyBoardLayout & {
	scale: number;
	anchor: { x: number; y: number };
	pivot: { x: number; y: number };
} => {
	const base = baseFrameSize();
	const portrait = main.height > main.width * 1.05;
	// Portrait: symbol grid ≈ 84% of the playfield width, sitting in the upper half.
	// Nov 27 2026: was 90%, which pushed the frame posts off both screen edges on phones
	// (posts span about 1.13x the grid). 84% keeps the posts on screen with a small margin.
	const targetFrameW = portrait
		? main.width * PORTRAIT_GRID_W_RATIO * (base.w / MM_BASE_GRID.w)
		: main.width * MOCKUP_FRAME_W_RATIO;
	let scale = targetFrameW / base.w;
	const frameH = base.h * scale;
	let centerY = portrait
		? main.height * 0.05 + frameH / 2
		: main.height * MOCKUP_BOARD_CENTER_Y_RATIO;

	const band = portrait ? null : landscapeFitBand(main);
	if (band) {
		// Main-layout units per border.png pixel, vertically, at scale 1.
		const unitY = MM_BASE_GRID.h / BOARD_FRAME_INNER.h;
		const anchorY = BOARD_FRAME_INNER.y + BOARD_FRAME_INNER.h / 2;
		const visibleH = (FRAME_VISIBLE_BOTTOM - FRAME_VISIBLE_TOP) * unitY;
		scale = Math.min(scale, (band.bottom - band.top) / visibleH);
		const topOff = (FRAME_VISIBLE_TOP - anchorY) * unitY * scale;
		const bottomOff = (FRAME_VISIBLE_BOTTOM - anchorY) * unitY * scale;
		// VA7 (Nov 17): seat the frame on the bar ("the board needs to be moved down"),
		// unless that would push the top leaves out of the band.
		centerY = Math.max(band.bottom - bottomOff, band.top - topOff);
	}

	return {
		x: main.width * 0.5,
		y: centerY,
		width: MM_BASE_GRID.w,
		height: MM_BASE_GRID.h,
		scale,
		anchor: { x: 0.5, y: 0.5 },
		pivot: { x: MM_BASE_GRID.w / 2, y: MM_BASE_GRID.h / 2 },
	};
};

/** @deprecated Use getMonkeyBoardLayout */
export const getMonkeyBoardCenter = (
	layoutType: LayoutMode,
	main: { width: number; height: number },
) => {
	const board = getMonkeyBoardLayout(layoutType, main);
	return { x: board.x, y: board.y };
};

/**
 * One transform for the combined board art.
 * Maps BOARD_FRAME_INNER (painted 6×5) onto the logical grid (cell centers =
 * board/6 and board/5 divisions).
 */
export const getMonkeyUnifiedFrameLayout = (board: MonkeyBoardLayout) => {
	const scaled = getScaledBoardRect(board);
	const { w: assetW, h: assetH } = MM_BORDER_ASSET;
	const { x: innerX, y: innerY, w: innerW, h: innerH } = BOARD_FRAME_INNER;
	const scaleX = scaled.width / innerW;
	const scaleY = scaled.height / innerH;
	return {
		x: scaled.x,
		y: scaled.y,
		width: Math.round(assetW * scaleX),
		height: Math.round(assetH * scaleY),
		anchor: {
			x: (innerX + innerW / 2) / assetW,
			y: (innerY + innerH / 2) / assetH,
		},
	};
};

/** Wood fill uses the same transform as the vine border (no separate bleed warp). */
export const getMonkeyBoardFillLayout = (board: MonkeyBoardLayout) =>
	getMonkeyUnifiedFrameLayout(board);

/** @deprecated Use getMonkeyUnifiedFrameLayout */
export const getMonkeyFrameBorderLayout = (board: MonkeyBoardLayout) =>
	getMonkeyUnifiedFrameLayout(board);

/** @deprecated Use getMonkeyUnifiedFrameLayout */
export const getMonkeyFrameBackLayout = (board: MonkeyBoardLayout) =>
	getMonkeyUnifiedFrameLayout(board);

/** @deprecated Use getMonkeyUnifiedFrameLayout */
export const getMonkeyFrameLayout = (board: MonkeyBoardLayout) => {
	const frame = getMonkeyUnifiedFrameLayout(board);
	return {
		x: frame.x,
		y: frame.y,
		width: frame.width,
		height: frame.height,
	};
};

/** Still PNG `monkey.png` is 662×903. Spine setup pose is 647×933, AABB y = −70.5. */
export const MONKEY_MASCOT = {
	/**
	 * FF mascot is ~555/1080 ≈ 0.51 of ref height; keep MM in that ballpark
	 * so he reads as a hero beside the board (still lands on the stump).
	 */
	heightScreenRatio: 0.46,
	aspect: 662 / 903,
	/** MM_Mascot_2.json skeleton size (not the 1260 atlas square). */
	spineSize: { w: 647.1044, h: 933.3954 },
	/** Setup-pose AABB min Y. Root is above the soles; pin soles to the stump. */
	spineBoundsMinY: -70.52268,
	/**
	 * Vertical sit only. X stays 0 so the feet stay on the plate point below
	 * at every aspect — a main-pixel X nudge drifts off the stump when the
	 * playfield is contain-fit and the jungle is cover-fit.
	 */
	spineNudge: { x: 0, y: -32 },
	/**
	 * Pale cut-face center of `jungle_bg_layer5.png` (1920×1080).
	 * Measured ellipse bbox 1538–1891 × 850–948. Y is on the standing surface.
	 */
	stumpBgRatio: { x: 0.893, y: 0.84 },
	/** Vertical only, in main px. Horizontal seat is `stumpBgRatio`. */
	stumpNudge: { x: 0, y: 18 },
} as const;

/**
 * Logo sits on the top beam of the vine frame, centered — wordmark is in the
 * upper portion of the square title plate.
 */
export const getMonkeyTitleLayout = (board: MonkeyBoardLayout, portrait = false) => {
	const frame = getMonkeyUnifiedFrameLayout(board);
	const centerX = frame.x + frame.width * (0.5 - frame.anchor.x);
	const topY = frame.y - frame.height * frame.anchor.y;
	if (portrait) {
		return {
			x: centerX,
			y: topY + frame.height * 0.01,
			width: Math.round(Math.min(frame.width * 0.42, board.width * (board.scale ?? 1) * 1.15)),
			anchor: { x: 0.5, y: 0.46 } as const,
		};
	}
	return fitTitleBelowTop(
		{
			x: centerX,
			y: topY + frame.height * 0.02,
			width: Math.round(frame.width * 0.36),
			anchor: { x: 0.5, y: 0.48 } as const,
		},
		board.y - (board.height * (board.scale ?? 1)) / 2,
	);
};

/**
 * Painted rows of title_art.png (1408×1408, alpha > 16): the wordmark plate only
 * fills rows 391–970, the rest of the square is transparent.
 */
export const TITLE_ART_PAINT = { top: 391 / 1408, bottom: 970 / 1408 } as const;
/** Gap kept between the main-layout top (the screen top when height-fitted) and the wordmark. */
export const TITLE_TOP_PAD = 14;
/** Gap kept between the wordmark and the first symbol row when it has to move down. */
export const TITLE_GRID_GAP = 6;

/**
 * Layout/scale only: the wide layout fills the full 1080 height, so the beam-centred logo
 * put its wordmark top above y = 0 (cut off at the default window). Keep the design
 * place and size when the wordmark fits; otherwise move it down to the pad, and only if
 * it would then reach the symbol grid, shrink it to fit between the pad and the grid.
 */
export const fitTitleBelowTop = <T extends { y: number; width: number; anchor: { y: number } }>(
	layout: T,
	gridTopY: number,
): T => {
	const heightFor = (width: number) =>
		width * (UI_ASSET_PIXELS.title_art.h / UI_ASSET_PIXELS.title_art.w) * INTRO_LOGO_RENDER_SCALE;
	const paintTop = (y: number, h: number) => y + (TITLE_ART_PAINT.top - layout.anchor.y) * h;
	const paintBottom = (y: number, h: number) => y + (TITLE_ART_PAINT.bottom - layout.anchor.y) * h;
	const h0 = heightFor(layout.width);
	if (paintTop(layout.y, h0) >= TITLE_TOP_PAD) return layout;
	const lowestBottom = Math.max(paintBottom(layout.y, h0), gridTopY - TITLE_GRID_GAP);
	const paintSpan = TITLE_ART_PAINT.bottom - TITLE_ART_PAINT.top;
	const fitH = Math.min(h0, (lowestBottom - TITLE_TOP_PAD) / paintSpan);
	const width = Math.round((layout.width * fitH) / h0);
	const h = heightFor(width);
	return { ...layout, width, y: TITLE_TOP_PAD - (TITLE_ART_PAINT.top - layout.anchor.y) * h };
};

/** Empty / fill bar art shares the board/border canvas (1564×1194). */
export const PROGRESS_BAR_CANVAS = { w: 1564, h: 1194 } as const;
/**
 * Green fill opaque rect on that canvas (inset inside the brown track).
 * VA14 (Nov 27 2026, Ryan: "you invented the bar ... the bar is supposed to be where these
 * vines are"): the bar sits inside the vine loop on top of the frame (track 322,113 950x26),
 * not on the wooden beam. Built by kc-art-gen/build_bar_rail.py from the pack's two strips.
 */
export const PROGRESS_BAR_FILL_RECT = { x: 298, y: 110, w: 990, h: 32 } as const; // VA15: square, the artist strip as drawn

/** Top-slot meter — board-local, same transform as wood/vines. */
export const MONKEY_PROGRESS_BAR = {
	/** Under the vine frame (z 100), so the vine loop draws over the bar's edges. */
	zIndex: 99,
} as const;

/** Full-canvas bar overlay aligned to BOARD_FRAME_INNER (slot sits above the 6×5). */
export const getMonkeyProgressBarBoardLayout = (boardW: number, boardH: number) => {
	const inner = BOARD_FRAME_INNER;
	const scaleX = boardW / inner.w;
	const scaleY = boardH / inner.h;
	return {
		x: -inner.x * scaleX,
		y: -inner.y * scaleY,
		width: PROGRESS_BAR_CANVAS.w * scaleX,
		height: PROGRESS_BAR_CANVAS.h * scaleY,
		zIndex: MONKEY_PROGRESS_BAR.zIndex,
	};
};

/** @deprecated Use getMonkeyProgressBarBoardLayout — screen coords drift from board pivot. */
export const getMonkeyProgressBarScreenLayout = (board: MonkeyBoardLayout) => {
	const frame = getMonkeyUnifiedFrameLayout(board);
	return {
		x: frame.x - frame.width * frame.anchor.x,
		y: frame.y - frame.height * frame.anchor.y,
		width: frame.width,
		height: frame.height,
		zIndex: MONKEY_PROGRESS_BAR.zIndex,
	};
};

/** Cover-fit jungle_bg geometry (the same rect as `Background.svelte`). */
const getJungleBgCover = (canvasW: number, canvasH: number) => {
	const cover = jungleCover(canvasW, canvasH);
	return { width: cover.width, height: cover.height, x: cover.x, y: cover.y };
};

export type MonkeyMascotMainTransform = {
	width: number;
	height: number;
	x: number;
	y: number;
	scale: number;
};

/** Feet on the jungle_bg stump (bg ratios → canvas → main-layout). */
export const getMonkeyMascotLayout = (
	main: MonkeyMascotMainTransform | { width: number; height: number },
	board?: MonkeyBoardLayout,
	canvas?: { width: number; height: number },
) => {
	const m = MONKEY_MASCOT;
	const canvasW = canvas?.width ?? main.width;
	const canvasH = canvas?.height ?? main.height;
	const portrait = canvasH > canvasW * 1.05;

	if (portrait && board) {
		// Gaia's Grotto phone portrait: character centered, head on the bottom
		// row, feet just above the spin row. The bar is not moved — if the
		// pocket under the grid is shorter than that, the mascot shrinks to it.
		const frame = getMonkeyUnifiedFrameLayout(board);
		const frameTop = frame.y - frame.height * frame.anchor.y;
		const innerBottom =
			frameTop +
			frame.height * ((BOARD_FRAME_INNER.y + BOARD_FRAME_INNER.h) / MM_BORDER_ASSET.h);
		const mainScale = 'scale' in main ? main.scale : 1;
		const mainCenterY = 'y' in main && 'scale' in main ? main.y : canvasH / 2;
		const mainTop = mainCenterY - (main.height * mainScale) / 2;
		const barFit = Math.min(canvasW / DESIGN_PORTRAIT.width, canvasH / DESIGN_PORTRAIT.height);
		const barTopCanvas =
			(canvasH - DESIGN_PORTRAIT.height * barFit) / 2 + UI_BAR_PORTRAIT.top * barFit;
		const barTopMain = (barTopCanvas - mainTop) / mainScale;
		const clearance = 10 / mainScale;
		const feetY = barTopMain - clearance;
		// The skeleton box is taller than the opaque hat. Scale so the top of the
		// hat stops just under the grid (Ryan, Nov 16 2026: the mascot must not
		// cover symbols on phones), feet still above the bar.
		const crownFill = 0.79;
		const gridGap = (canvasH * 0.006) / mainScale;
		const height = Math.max(1, (feetY - innerBottom - gridGap) / crownFill);
		const width = height * m.aspect;
		return {
			x: main.width * 0.5,
			y: feetY,
			width,
			height,
		};
	}

	const height = main.height * m.heightScreenRatio;
	const width = height * m.aspect;
	const bg = getJungleBgCover(canvasW, canvasH);
	const stumpCanvasX = bg.x - bg.width / 2 + m.stumpBgRatio.x * bg.width;
	const stumpCanvasY = bg.y - bg.height / 2 + m.stumpBgRatio.y * bg.height;

	const mainX = 'x' in main && 'scale' in main ? main.x : canvasW / 2;
	const mainY = 'y' in main && 'scale' in main ? main.y : canvasH / 2;
	const mainScale = 'scale' in main ? main.scale : 1;

	// Do not clamp into the main rect. On a wide fullscreen the cover-fitted
	// stump sits past the 16:9 playfield, and clamping walked the monkey off it.
	const feetX =
		main.width * 0.5 + (stumpCanvasX - mainX) / mainScale + m.stumpNudge.x;
	const feetY =
		main.height * 0.5 + (stumpCanvasY - mainY) / mainScale + m.stumpNudge.y;

	return { x: feetX, y: feetY, width, height };
};

export const isMonkeyMascotVisible = (layoutType: LayoutMode) => {
	void layoutType;
	return true;
};
