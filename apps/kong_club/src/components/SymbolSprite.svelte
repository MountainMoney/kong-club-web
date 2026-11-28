<script lang="ts">
	import { onMount } from 'svelte';
	import { DropShadowFilter, GlowFilter } from 'pixi-filters';
	import { Sprite } from 'pixi-svelte';

	import { getSymbolInfo } from '../game/utils';
	import { getSymbolSpriteLayout } from '../game/symbolSpriteLayout';
	import type { SymbolState } from '../game/types';

	type Props = {
		x?: number;
		y?: number;
		state?: SymbolState;
		symbolInfo: ReturnType<typeof getSymbolInfo>;
		highlight?: boolean;
		oncomplete?: () => void;
	};

	const props: Props = $props();

	const layout = $derived(
		getSymbolSpriteLayout(props.symbolInfo.assetKey, props.symbolInfo.sizeRatios),
	);

	const dropShadow = new DropShadowFilter({
		color: 0x000000,
		alpha: 0.21,
		blur: 2,
		offset: { x: 3, y: 4 },
		quality: 3,
	});

	const winGlow = new GlowFilter({
		distance: 16,
		outerStrength: 1.4,
		innerStrength: 0.2,
		color: 0xffd56a,
		quality: 0.3,
	});

	const useDropShadow = $derived(
		props.symbolInfo.assetKey !== 'ST' &&
			props.symbolInfo.assetKey !== 'CB' &&
			props.symbolInfo.assetKey !== 'CS' &&
			props.symbolInfo.assetKey !== 'CG',
	);
	/** Same filter list every frame — swapping arrays recompiles DropShadow and blinks black. */
	const filters = [dropShadow, winGlow];
	winGlow.outerStrength = 0;
	winGlow.innerStrength = 0;

	let glowRaf = 0;

	/**
	 * Nov 27 2026 (Ryan: "Toucan animation"): the artist's pack has no toucan Spine, so the still
	 * picture gets the same two moves the artist gave every other symbol, read from their Spine
	 * keys: `landing` (squash and bounce, 0.53 s) and `activation` (hop, pulse, small tilt, 0.97 s).
	 * Times in seconds; offsets are a share of the picture height, down is positive.
	 */
	type Key = [time: number, value: number];
	const TOUCAN_MOVES = {
		land: {
			seconds: 0.53,
			sx: [[0, 0.903], [0.13, 1.146], [0.33, 1]] as Key[],
			sy: [[0, 1.073], [0.13, 0.903], [0.33, 1]] as Key[],
			dy: [[0, -0.037], [0.2, 0.057], [0.53, 0]] as Key[],
			rot: [[0, 0]] as Key[],
			glow: [[0, 0]] as Key[],
		},
		win: {
			seconds: 0.97,
			sx: [[0, 1], [0.17, 1.05], [0.53, 0.95], [0.87, 1]] as Key[],
			sy: [[0, 1], [0.17, 1.05], [0.53, 0.95], [0.87, 1]] as Key[],
			dy: [[0, 0], [0.17, -0.1], [0.77, 0]] as Key[],
			rot: [[0, 0], [0.3, 2.45], [0.63, -0.92], [0.97, 0]] as Key[],
			glow: [[0, 0], [0.27, 1.7], [0.97, 0]] as Key[],
		},
	};
	const at = (keys: Key[], t: number) => {
		if (t <= keys[0][0]) return keys[0][1];
		for (let i = 1; i < keys.length; i += 1) {
			const [t1, v1] = keys[i];
			if (t > t1) continue;
			const [t0, v0] = keys[i - 1];
			const p = (t - t0) / (t1 - t0);
			return v0 + (v1 - v0) * (0.5 - Math.cos(p * Math.PI) / 2);
		}
		return keys[keys.length - 1][1];
	};
	const REST = { sx: 1, sy: 1, dy: 0, rot: 0 };
	let move = $state(REST);
	const animated = $derived(props.symbolInfo.assetKey === 'ST');

	// Defer so parent handlers can assign oncomplete before the callback runs.
	// land/win/static share the same sprite info object — depend on state explicitly.
	// The toucan answers when its move ends, like the Spine symbols do.
	$effect(() => {
		const state = props.state;
		props.symbolInfo.assetKey;
		const clip = animated && (state === 'land' || state === 'win') ? TOUCAN_MOVES[state] : null;
		if (!clip) {
			move = REST;
			queueMicrotask(() => props.oncomplete?.());
			return;
		}
		let raf = 0;
		const start = performance.now();
		const tick = () => {
			const t = (performance.now() - start) / 1000;
			if (t >= clip.seconds) {
				move = REST;
				winGlow.outerStrength = 0;
				props.oncomplete?.();
				return;
			}
			move = { sx: at(clip.sx, t), sy: at(clip.sy, t), dy: at(clip.dy, t), rot: at(clip.rot, t) };
			winGlow.outerStrength = at(clip.glow, t);
			raf = requestAnimationFrame(tick);
		};
		tick();
		return () => {
			cancelAnimationFrame(raf);
			winGlow.outerStrength = 0;
		};
	});

	const anchorY = $derived(
		typeof layout.anchor === 'number' ? layout.anchor : ((layout.anchor as { y?: number })?.y ?? 0.5),
	);

	$effect(() => {
		dropShadow.alpha = useDropShadow ? 0.21 : 0;
	});

	$effect(() => {
		cancelAnimationFrame(glowRaf);
		if (!props.highlight) {
			winGlow.outerStrength = 0;
			winGlow.innerStrength = 0;
			return;
		}
		winGlow.innerStrength = 0.2;
		const start = performance.now();
		const tick = () => {
			const t = (performance.now() - start) / 1000;
			winGlow.outerStrength = 1.55 + Math.sin(t * Math.PI * 1.8) * 0.45;
			glowRaf = requestAnimationFrame(tick);
		};
		tick();
	});

	onMount(() => () => cancelAnimationFrame(glowRaf));
</script>

<Sprite
	x={props.x}
	y={(props.y ?? 0) + layout.height * (move.dy + (1 - move.sy) * (1 - anchorY))}
	anchor={layout.anchor}
	key={props.symbolInfo.assetKey}
	width={layout.width * move.sx}
	height={layout.height * move.sy}
	rotation={(move.rot * Math.PI) / 180}
	filters={filters}
/>
