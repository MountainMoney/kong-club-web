/**
 * Fixed-stage shell (same approach as Maia's Mysteries, Ryan's Nov 17 video).
 *
 * The page a player opens (Stake's iframe, a phone, a resized desktop window) is the SHELL. It
 * shows a blurred jungle backdrop and an iframe of the game at a fixed design size:
 * 1920x1080 when the window is wider than tall, 1080x1920 when taller than wide. The iframe is
 * scaled uniformly to fit (contain) and centred, so nothing is ever cropped at any size.
 *
 * Inside the iframe (`?kcstage=1`) the game's window is always exactly the design size, so the
 * existing layout code (utils-layout, kongClubLayout, the bar, modals) only ever sees 16:9 or
 * 9:16 and never has to cope with odd shapes.
 *
 * Debug: `?noshell=1` runs the game straight in the page with no shell.
 */
export const STAGE_PARAM = 'kcstage';

export const STAGE_SIZES = {
	landscape: { width: 1920, height: 1080 },
	portrait: { width: 1080, height: 1920 },
} as const;

/** True inside the shell's iframe (or when the shell is turned off). */
export const isStageFrame = () => {
	if (typeof window === 'undefined') return true;
	const params = new URLSearchParams(window.location.search);
	return params.get(STAGE_PARAM) === '1' || params.get('noshell') === '1';
};

/** URL for the iframe: the same page, path, query (sessionID, rgs_url, lang, replay...) and hash, plus the stage flag. */
export const stageFrameUrl = () => {
	const url = new URL(window.location.href);
	url.searchParams.set(STAGE_PARAM, '1');
	return url.pathname + url.search + url.hash;
};

/** Pick the design size for a window and the uniform scale/offset that fits it. */
export const fitStage = (width: number, height: number) => {
	const portrait = height > width;
	const design = portrait ? STAGE_SIZES.portrait : STAGE_SIZES.landscape;
	const scale = Math.min(width / design.width, height / design.height);
	return {
		portrait,
		width: design.width,
		height: design.height,
		scale,
		x: (width - design.width * scale) / 2,
		y: (height - design.height * scale) / 2,
	};
};
