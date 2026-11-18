/**
 * One uniform cover for every jungle background layer.
 *
 * Plates are 16:9. Scale is `max(canvas / plate)` and the rect is centered, so
 * the art is cropped and never stretched. Day, sunny, and midnight sprites
 * share this rect. Tree and bush spines use the same scale (not a second
 * sx/sy) so they stay registered to the plate.
 *
 * PR #14 (`cursor/bonus-animated-backgrounds-c564`) mounts sunny/midnight
 * tree and bush spines with the same `treeLayout` / `bushLayout` markers.
 * Those spines should spread `spineOnPlate` from this module. On merge, keep
 * PR #14's bonus spine keys and this file's cover math.
 */

export const JUNGLE_PLATE = { w: 1920, h: 1080 } as const;

/** `jungle_bg_super.png` is 1376×768, not 16:9. Cover it on its own pixels. */
export const JUNGLE_SUPER_PLATE = { w: 1376, h: 768 } as const;

/**
 * Slot `树` attachment center on bone `all` (origin). The region is the
 * 1920×1080 foreground plate, the same pixels as `jungle_bg_layer3.png`.
 */
export const TREE_PLATE_MARKER = { x: 106.378, y: 372.2437 } as const;

/** Slot `灌木` attachment center. */
export const BUSH_PLATE_MARKER = { x: 0, y: 552.8258 } as const;

/**
 * Extra plate pixels. Scale stays the cover scale — this only slides the spine.
 * Positive x moves the spine left. Positive y moves it down (spine +Y is up).
 * Measured registration on a uniform 16:9 plate is already the static tree.
 */
/**
 * VA8 (Nov 17, law): "no overlap ... blue pixels right here." The tree spine's trunk stops a
 * hair short of the plate's left edge (and sways), so a 1–2 px strip of sky showed beside it.
 * Slide the tree spine a few plate pixels left so the trunk always runs off-canvas.
 */
export const TREE_PLATE_NUDGE = { x: 14, y: 0 } as const;
export const BUSH_PLATE_NUDGE = { x: 0, y: 0 } as const;

export type CoverRect = {
	x: number;
	y: number;
	width: number;
	height: number;
	anchor: 0.5;
	/** Plate pixels → canvas pixels. One number for x and y. */
	scale: number;
};

export const coverPlate = (
	canvasW: number,
	canvasH: number,
	plateW: number,
	plateH: number,
	/** Extra canvas pixels past the viewport so a subpixel edge cannot show the page. */
	bleed = 0,
): CoverRect => {
	const scale = Math.max((canvasW + bleed) / plateW, (canvasH + bleed) / plateH);
	return {
		x: canvasW / 2,
		y: canvasH / 2,
		width: Math.ceil(plateW * scale),
		height: Math.ceil(plateH * scale),
		anchor: 0.5,
		scale,
	};
};

/** Two pixels past every edge. Kills the left-edge seam without a second scale. */
export const JUNGLE_COVER_BLEED = 4;

export const jungleCover = (canvasW: number, canvasH: number): CoverRect =>
	coverPlate(canvasW, canvasH, JUNGLE_PLATE.w, JUNGLE_PLATE.h, JUNGLE_COVER_BLEED);

/**
 * Park a spine whose marker attachment is the jungle plate.
 * spine-pixi draws skeleton +Y up, so
 * `x = cover.x - marker.x * s`, `y = cover.y + marker.y * s`.
 */
export const spineOnPlate = (
	cover: CoverRect,
	marker: { x: number; y: number },
	nudge: { x: number; y: number } = { x: 0, y: 0 },
) => {
	const s = cover.scale;
	return {
		x: cover.x - (marker.x + nudge.x) * s,
		y: cover.y + (marker.y + nudge.y) * s,
		scale: s,
	};
};
