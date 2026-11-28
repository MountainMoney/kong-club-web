<script lang="ts">
	/**
	 * VA9: one anticipating reel, drawn in the style picked on the dev panel
	 * (game/anticipationFx.svelte.ts). Original Kong Club looks, drawn in code.
	 */
	import { Container, Graphics } from 'pixi-svelte';

	import { BOARD_DIMENSIONS, SYMBOL_SIZE } from '../game/constants';
	import type { AnticipationStyle } from '../game/anticipationFx.svelte';
	import { getSymbolX, getSymbolY } from '../game/utils';

	type Props = {
		reelIndex: number;
		/** Rows lit on this reel (0 = top). */
		rows: number[];
		/** Rows a scatter could still land in (drawn hotter). */
		hotRows: Set<number>;
		/** 'dim' darkens a reel that is not waiting (Spotlight look). */
		style: AnticipationStyle | 'dim';
		/** Seconds since the tease started. */
		t: number;
	};

	const props: Props = $props();

	const COL_W = SYMBOL_SIZE * 0.98;
	const BOARD_H = BOARD_DIMENSIONS.y * SYMBOL_SIZE;
	const GOLD = 0xffd84a;
	const CREAM = 0xfff6c2;
	const EMBER = 0xff8a1f;

	/** Cheap repeatable 0..1 hash so particles keep their lanes frame to frame. */
	const hash = (n: number) => {
		const x = Math.sin(n * 127.1 + props.reelIndex * 311.7) * 43758.5453;
		return x - Math.floor(x);
	};

	const fadeIn = $derived(Math.min(1, props.t / 0.25));
	const pulse = $derived((Math.sin(props.t * 6.2) + 1) * 0.5);

	const drawBeam = (g: import('pixi.js').Graphics) => {
		g.clear();
		const half = COL_W / 2;
		// Soft outer glow: stacked widening bands, fading out.
		for (let i = 4; i >= 1; i -= 1) {
			const grow = i * 7;
			g.roundRect(-half - grow, -grow, COL_W + grow * 2, BOARD_H + grow * 2, 14 + grow);
			g.fill({ color: GOLD, alpha: (0.05 + pulse * 0.03) * fadeIn });
		}
		// Column body: brighter toward the middle.
		g.roundRect(-half, 0, COL_W, BOARD_H, 12);
		g.fill({ color: GOLD, alpha: (0.16 + pulse * 0.1) * fadeIn });
		g.rect(-half * 0.45, 0, half * 0.9, BOARD_H);
		g.fill({ color: CREAM, alpha: (0.1 + pulse * 0.08) * fadeIn });
		// Edges.
		g.roundRect(-half, 0, COL_W, BOARD_H, 12);
		g.stroke({ color: CREAM, width: 3 + pulse * 1.5, alpha: 0.9 * fadeIn });
		// Rising sparkles.
		for (let i = 0; i < 14; i += 1) {
			const speed = 0.35 + hash(i) * 0.5;
			const phase = (props.t * speed + hash(i + 40)) % 1;
			const y = BOARD_H * (1 - phase);
			const x = (hash(i + 80) - 0.5) * COL_W * 0.8;
			const r = 1.6 + hash(i + 120) * 2.6;
			g.circle(x, y, r);
			g.fill({ color: CREAM, alpha: Math.sin(phase * Math.PI) * 0.9 * fadeIn });
		}
	};

	const drawSpotlight = (g: import('pixi.js').Graphics) => {
		g.clear();
		const half = COL_W / 2;
		g.roundRect(-half, 0, COL_W, BOARD_H, 12);
		g.fill({ color: CREAM, alpha: (0.08 + pulse * 0.06) * fadeIn });
		for (let i = 3; i >= 1; i -= 1) {
			const grow = i * 4;
			g.roundRect(-half - grow, -grow, COL_W + grow * 2, BOARD_H + grow * 2, 12 + grow);
			g.stroke({ color: GOLD, width: 2.5, alpha: (0.25 + pulse * 0.25) * fadeIn / i });
		}
		g.roundRect(-half, 0, COL_W, BOARD_H, 12);
		g.stroke({ color: CREAM, width: 3.5, alpha: 0.95 * fadeIn });
	};

	const drawEmbers = (g: import('pixi.js').Graphics) => {
		g.clear();
		const half = COL_W / 2;
		// Warm column, hotter at the bottom.
		const bands = 8;
		for (let i = 0; i < bands; i += 1) {
			const y = (BOARD_H / bands) * i;
			const heat = i / (bands - 1);
			g.rect(-half, y, COL_W, BOARD_H / bands + 1);
			g.fill({ color: EMBER, alpha: (0.04 + heat * 0.2 + pulse * 0.05) * fadeIn });
		}
		g.roundRect(-half, 0, COL_W, BOARD_H, 12);
		g.stroke({ color: 0xffb347, width: 3 + pulse * 1.2, alpha: 0.85 * fadeIn });
		for (let i = 0; i < 22; i += 1) {
			const speed = 0.45 + hash(i) * 0.7;
			const phase = (props.t * speed + hash(i + 7)) % 1;
			const y = BOARD_H * (1 - phase * 0.95);
			const sway = Math.sin(props.t * 3 + i) * 6;
			const x = (hash(i + 60) - 0.5) * COL_W * 0.85 + sway;
			const r = 1.4 + hash(i + 90) * 2.8 * (1 - phase);
			g.circle(x, y, r);
			g.fill({
				color: phase < 0.5 ? 0xffe08a : EMBER,
				alpha: (1 - phase) * 0.95 * fadeIn,
			});
		}
	};

	const drawRings = (g: import('pixi.js').Graphics) => {
		g.clear();
		const half = COL_W / 2;
		g.roundRect(-half, 0, COL_W, BOARD_H, 12);
		g.stroke({ color: GOLD, width: 2.5, alpha: 0.7 * fadeIn });
		for (const row of props.rows) {
			const cy = getSymbolY(row);
			const hot = props.hotRows.has(row);
			for (let k = 0; k < 2; k += 1) {
				const phase = (props.t * 1.4 + k * 0.5 + row * 0.13) % 1;
				const r = SYMBOL_SIZE * (0.18 + phase * 0.42);
				g.circle(0, cy, r);
				g.stroke({
					color: hot ? CREAM : GOLD,
					width: 3 * (1 - phase) + 1,
					alpha: (1 - phase) * (hot ? 0.95 : 0.5) * fadeIn,
				});
			}
		}
	};

	const drawClassic = (g: import('pixi.js').Graphics) => {
		g.clear();
		const half = SYMBOL_SIZE * 0.46;
		for (const row of props.rows) {
			const hot = props.hotRows.has(row);
			const cy = getSymbolY(row);
			const expand = hot ? 1.5 + pulse * 2.2 : 0.5 + pulse * 0.8;
			g.roundRect(-half - expand, cy - half - expand, half * 2 + expand * 2, half * 2 + expand * 2, 10);
			g.stroke({ color: 0xffe066, width: hot ? 3.4 + pulse * 1.4 : 2.2, alpha: hot ? 0.95 : 0.45 });
		}
	};

	/**
	 * VA13 (Nov 22 2026): Ryan wants an anticipation that is Kong Club's own, not a Le Bandit
	 * copy and not the glow looks: "Vines light up". Two jungle vines grow up the sides of the
	 * waiting column, sway, and pulse brighter, with leaves on them and a few leaves drifting
	 * down the column. Same greens and outline as the board's vine frame.
	 */
	const VINE_DARK = 0x1f4d1a;
	const VINE = 0x5fae35;
	const VINE_LIT = 0xc9f56a;
	const drawVines = (g: import('pixi.js').Graphics) => {
		g.clear();
		const half = COL_W / 2;
		const grow = Math.min(1, props.t / 0.55);
		const top = BOARD_H * (1 - grow);
		const step = 14;
		for (const side of [-1, 1]) {
			const vx = (y: number) =>
				side * (half - 4) + Math.sin(y * 0.022 + props.t * 2.4 + side) * 7;
			const trace = () => {
				g.moveTo(vx(BOARD_H), BOARD_H);
				for (let y = BOARD_H - step; y >= top; y -= step) g.lineTo(vx(y), y);
			};
			trace();
			g.stroke({ color: VINE_DARK, width: 11, cap: 'round', join: 'round' });
			trace();
			g.stroke({ color: VINE, width: 6.5, cap: 'round', join: 'round' });
			trace();
			g.stroke({ color: VINE_LIT, width: 3, alpha: 0.25 + pulse * 0.75, cap: 'round', join: 'round' });
			// Leaves, alternating sides of the vine, each lighting up as a wave runs upward.
			for (let i = 0, y = BOARD_H - 40; y >= top + 10; y -= 62, i += 1) {
				const out = (i % 2 === 0 ? 1 : -1) * 13;
				const x = vx(y) + out;
				const lit = (Math.sin(props.t * 6.2 - i * 0.9) + 1) * 0.5;
				g.ellipse(x, y, 13, 7.5);
				g.fill({ color: VINE_DARK });
				g.ellipse(x, y, 10, 5);
				g.fill({ color: VINE });
				g.ellipse(x, y, 10, 5);
				g.fill({ color: VINE_LIT, alpha: lit * 0.85 });
			}
		}
		// Leaves drifting down the waiting column.
		for (let i = 0; i < 6; i += 1) {
			const speed = 0.22 + hash(i) * 0.2;
			const phase = (props.t * speed + hash(i + 30)) % 1;
			const y = BOARD_H * phase;
			const x = (hash(i + 60) - 0.5) * COL_W * 0.6 + Math.sin(props.t * 2 + i * 1.7) * 12;
			const tilt = Math.sin(props.t * 3 + i) * 3;
			g.ellipse(x, y, 9 + tilt * 0.4, 5 - tilt * 0.3);
			g.fill({ color: VINE_DARK, alpha: Math.sin(phase * Math.PI) * fadeIn });
			g.ellipse(x, y, 6.5 + tilt * 0.4, 3 - tilt * 0.3);
			g.fill({ color: VINE_LIT, alpha: Math.sin(phase * Math.PI) * 0.9 * fadeIn });
		}
	};

	const drawDimReel = (g: import('pixi.js').Graphics) => {
		g.clear();
		g.rect(-SYMBOL_SIZE / 2, 0, SYMBOL_SIZE, BOARD_H);
		g.fill({ color: 0x000000, alpha: 0.5 * fadeIn });
	};

	const draw = $derived(
		props.style === 'dim'
			? drawDimReel
			: props.style === 'vines'
			? drawVines
			: props.style === 'spotlight'
			? drawSpotlight
			: props.style === 'embers'
				? drawEmbers
				: props.style === 'rings'
					? drawRings
					: props.style === 'classic'
						? drawClassic
						: drawBeam,
	);
</script>

<Container x={getSymbolX(props.reelIndex)} y={0}>
	<Graphics {draw} />
</Container>
