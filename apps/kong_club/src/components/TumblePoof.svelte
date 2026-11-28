<script lang="ts" module>
	import * as PIXI from 'pixi.js';

	import { assetUrl } from '../game/assetUrl';
	import { statePuffArt } from '../game/cardArt.svelte';

	/** VA13: AI puff strips, 6 frames each (kc-art-gen/build_va13.py). Loaded once per set. */
	const PUFF_FRAMES = 6;
	const puffCache: Record<string, PIXI.Texture[] | 'loading'> = {};
	export const loadPuffFrames = (set: string) => {
		if (set === 'old' || puffCache[set]) return;
		puffCache[set] = 'loading';
		const urls = Array.from({ length: PUFF_FRAMES }, (_, i) =>
			assetUrl(`/assets/sprites/puff/gen${set}/${i}.webp`),
		);
		void PIXI.Assets.load<PIXI.Texture>(urls)
			.then((tex) => {
				puffCache[set] = urls.map((url) => tex[url]);
			})
			.catch(() => {
				delete puffCache[set];
			});
	};
	const puffFrames = (set: string) => {
		const cached = puffCache[set];
		return Array.isArray(cached) ? cached : undefined;
	};
	// Warm the picked set when the game loads, so the first win already has its frames.
	loadPuffFrames(statePuffArt.set);
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { linear } from 'svelte/easing';
	import { BaseSprite, Container, Graphics } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { SYMBOL_SIZE } from '../game/constants';
	import { CLUSTER_POOF_MS } from '../game/clusterConnectionTempo';

	type Props = {
		oncomplete?: () => void;
	};

	const props: Props = $props();

	/**
	 * Win puff. VA11: the old burst (eight tiny dots, 127 ms) was "bad". VA13: Ryan liked the
	 * cartoon puff but found the code-drawn one "basic and polygonal" and asked for an
	 * AI-generated puff animation. Sets '1' / '2' play a 6-frame strip; 'old' (or frames not
	 * loaded yet) plays the code-drawn puff.
	 */
	const R = SYMBOL_SIZE * 0.4;
	const LOBES = 8;
	const OUTLINE = 0x3b2414;
	/** A puff frame is drawn this wide (the art fills about 60% of its frame). */
	// VA14 (Nov 27 2026, Ryan: "the poof needs to be a little smaller ... used to be smaller").
	const FRAME_SIZE = SYMBOL_SIZE * 1.12;
	const p = new Tween(0);

	loadPuffFrames(statePuffArt.set);
	const frames = puffFrames(statePuffArt.set);
	const frameIndex = $derived(Math.min(PUFF_FRAMES - 1, Math.floor(p.current * PUFF_FRAMES)));

	let settled = false;
	const finish = () => {
		if (settled) return;
		settled = true;
		props.oncomplete?.();
	};

	onMount(() => {
		const duration = Math.max(90, CLUSTER_POOF_MS / Math.max(0.5, stateBetDerived.timeScale()));
		void p.set(1, { duration, easing: linear }).then(finish);
		const id = setTimeout(finish, duration + 40);
		return () => {
			clearTimeout(id);
			finish();
		};
	});

	const easeOut = (t: number) => 1 - (1 - t) ** 3;
	const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

	const drawPuff = (t: number) => (g: PIXI.Graphics) => {
		g.clear();
		if (t <= 0 || t >= 1) return;
		const swell = easeOut(clamp01(t / 0.3)); // blob grows
		const open = clamp01((t - 0.22) / 0.4); // ring opens
		const fly = clamp01((t - 0.55) / 0.45); // bits fly out
		const ringR = R * (0.25 + 0.6 * swell + 0.35 * easeOut(fly));
		const lobeR = R * (0.34 * swell) * (1 - 0.35 * open) * (1 - 0.75 * fly);
		const spin = t * 0.5;
		if (lobeR <= 0.5) return;
		// Dark outline first, white fill on top, so the lobes read as one scalloped cloud.
		for (const [extra, color] of [
			[Math.max(2, R * 0.045), OUTLINE],
			[0, 0xffffff],
		] as const) {
			for (let i = 0; i < LOBES; i += 1) {
				const a = (i / LOBES) * Math.PI * 2 + spin;
				const wobble = 1 + 0.08 * Math.sin(i * 2.4);
				g.circle(Math.cos(a) * ringR * wobble, Math.sin(a) * ringR * wobble, lobeR + extra);
			}
			if (open < 1) g.circle(0, 0, ringR * (1 - open) + extra * (open < 0.5 ? 1 : 0));
			g.fill({ color });
		}
	};
</script>

{#if frames}
	<BaseSprite texture={frames[frameIndex]} anchor={0.5} width={FRAME_SIZE} height={FRAME_SIZE} />
{:else}
	<Container alpha={1 - clamp01((p.current - 0.82) / 0.18)}>
		<Graphics draw={drawPuff(p.current)} />
	</Container>
{/if}
