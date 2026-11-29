<script lang="ts">
	/**
	 * VA15 (Nov 29 2026, Ryan: "I'd like if the plus two free spins looked a little better, more
	 * like, cleaner, like the Maia's Mysteries game"). Same banner Maia uses, as its session
	 * described it: a dark band opens across the board, the line slides in from the left, holds,
	 * slides out to the right, and the band closes. No glow, no particles. Text is drawn by the
	 * game in its own number font, all white. The thin lines are the UI accent green.
	 */
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cubicIn, cubicOut } from 'svelte/easing';
	import { Container, Graphics, Rectangle, Text } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';
	import { waitForTimeout } from 'utils-shared/wait';

	import { BOARD_DIMENSIONS, SYMBOL_SIZE } from '../game/constants';
	import { ensurePrizeNumberFont } from '../game/introFont';
	import { PRIZE_NUMBER_FONT, PRIZE_NUMBER_WEIGHT } from '../game/prizeNumberFont';
	import { getPixiTextResolution } from '../game/pixiTextCrisp';

	type Props = { text: string; oncomplete: () => void };
	const props: Props = $props();

	/** Maia's timings at normal speed (ms). */
	const BANNER_MS = { open: 200, slideIn: 300, hold: 800, slideOut: 280, close: 180 };
	const ACCENT = 0xa8da52;
	const BOARD_W = BOARD_DIMENSIONS.x * SYMBOL_SIZE;
	const BOARD_H = BOARD_DIMENSIONS.y * SYMBOL_SIZE;
	const BAND_W = BOARD_W * 1.02;
	const FONT = SYMBOL_SIZE * 0.62;
	const BAND_H = FONT + 46;
	const CENTRE = { x: BOARD_W / 2 - SYMBOL_SIZE / 2, y: BOARD_H / 2 - 20 };

	const open = new Tween(0);
	const slide = new Tween(-1); // -1 off the left edge, 0 centred, 1 off the right edge
	let fontReady = $state(false);
	/** Once it has played, nothing of it stays on the board. */
	let done = $state(false);

	onMount(() => {
		void ensurePrizeNumberFont().then(() => (fontReady = true));
		let alive = true;
		void (async () => {
			const speed = Math.max(0.5, stateBetDerived.timeScale());
			await open.set(1, { duration: BANNER_MS.open / speed, easing: cubicOut });
			await slide.set(0, { duration: BANNER_MS.slideIn / speed, easing: cubicOut });
			await waitForTimeout(BANNER_MS.hold / speed);
			await slide.set(1, { duration: BANNER_MS.slideOut / speed, easing: cubicIn });
			await open.set(0, { duration: BANNER_MS.close / speed, easing: cubicIn });
			done = true;
			if (alive) props.oncomplete();
		})();
		return () => {
			alive = false;
		};
	});

	const drawBand = (g: import('pixi.js').Graphics) => {
		g.clear();
		g.rect(-BAND_W / 2, -BAND_H / 2, BAND_W, BAND_H).fill({ color: 0x0d0d0d, alpha: 0.92 });
		g.rect(-BAND_W / 2, -BAND_H / 2, BAND_W, 5).fill({ color: ACCENT });
		g.rect(-BAND_W / 2, BAND_H / 2 - 5, BAND_W, 5).fill({ color: ACCENT });
		g.rect(-BAND_W / 2, -BAND_H / 2 + 10, BAND_W, 2).fill({ color: ACCENT, alpha: 0.35 });
		g.rect(-BAND_W / 2, BAND_H / 2 - 12, BAND_W, 2).fill({ color: ACCENT, alpha: 0.35 });
	};

	const style = $derived({
		fontFamily: fontReady ? PRIZE_NUMBER_FONT : 'Arial',
		fontSize: FONT,
		fontWeight: PRIZE_NUMBER_WEIGHT,
		fill: 0xffffff,
		align: 'center' as const,
	});
</script>

{#if !done}
<Container x={CENTRE.x} y={CENTRE.y}>
	<Container scale={{ x: 1, y: open.current }}>
		<Graphics draw={drawBand} />
	</Container>
	<Container>
		<Rectangle
			isMask
			x={-BAND_W / 2}
			y={-BAND_H / 2}
			width={BAND_W}
			height={BAND_H}
		/>
		<Text
			anchor={0.5}
			x={slide.current * BAND_W}
			text={props.text}
			{style}
			resolution={getPixiTextResolution()}
		/>
	</Container>
</Container>
{/if}
