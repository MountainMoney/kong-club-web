<script lang="ts" module>
	export type EmitterEventBlackScreen =
		| { type: 'blackScreenFadeIn' }
		| { type: 'blackScreenFadeOut' }
		/** Fade the closed curtain as a whole (GG intro card backdrop dim in / out). */
		| {
				type: 'blackScreenCover';
				alpha: number;
				durationMs: number;
				/** Default 'outCubic' (intro card). The upgrade card's dim-out uses 'inQuad'. */
				easing?: 'outCubic' | 'inQuad';
		  };
</script>

<script lang="ts">
	// Scene curtain: VA1 (Nov 17) replaced the GG keyhole iris with a simple fade to black.
	// Closes over closeMs (easeInQuad), holds, then opens over openMs (easeOutCubic).
	import { Tween } from 'svelte/motion';

	import { Rectangle, Sprite } from 'pixi-svelte';
	import { waitForTimeout } from 'utils-shared/wait';

	import { zIndexes } from '../game/constants';
	import { bonusScreenAnimMs } from '../game/bonusScreenWait';
	import { getContext } from '../game/context';
	import { GG_CURTAIN, ggEaseInQuad, ggEaseOutCubic } from '../game/ggTransitions';
	import { jungleCover } from '../game/backgroundCover';
	import { hasLoadedAssetTexture } from '../game/introAssets';

	const context = getContext();

	type Phase = 'open' | 'closing' | 'closed' | 'opening';
	let phase = $state<Phase>('open');
	let token = 0;
	const progress = new Tween(0);
	/** Whole-curtain alpha while closed. 1 = fully covered. */
	const cover = new Tween(1);

	/** 1 = open, 0 = shut. A plain fade, so no GG iris ember snap. */
	const openness = $derived.by(() => {
		const x = progress.current;
		if (phase === 'open') return 1;
		if (phase === 'closed') return 0;
		if (phase === 'closing') return 1 - ggEaseInQuad(x);
		return ggEaseOutCubic(x);
	});

	const canvas = $derived(context.stateLayoutDerived.canvasSizes());
	/**
	 * Nov 27 2026 (Ryan: match MM, no black frame): the curtain is still a simple fade, but it
	 * fades to the jungle picture, darkened, instead of solid black. Falls back to black if the
	 * picture is not loaded.
	 */
	// Nov 28 2026: turned off. In the owner's video (20261128-0624, 1:52) the Total Win ghosted
	// through the picture and it showed the day jungle during a sunset bonus. Back to the solid
	// black fade (VA1) until a version is approved. Add a key here to turn the picture back on.
	const CURTAIN_ART_KEYS: readonly string[] = [];
	const CURTAIN_ART_TINT = 0x4a4a4a;
	const curtainArtKey = $derived(
		CURTAIN_ART_KEYS.find((key) => hasLoadedAssetTexture(context.stateApp.loadedAssets, key)),
	);
	const curtainFit = $derived(jungleCover(canvas.width, canvas.height));
	const curtainAlpha = $derived(cover.current * (1 - Math.max(0, openness)));
	const close = async () => {
		if (phase === 'closed') {
			if (cover.target < 0.999) await cover.set(1, { duration: bonusScreenAnimMs(GG_CURTAIN.closeMs), easing: ggEaseInQuad });
			return;
		}
		const t = ++token;
		cover.set(1, { duration: 0 });
		phase = 'closing';
		progress.set(0, { duration: 0 });
		await progress.set(1, { duration: bonusScreenAnimMs(GG_CURTAIN.closeMs) });
		if (t === token) phase = 'closed';
	};

	const open = async () => {
		if (phase !== 'closed') return;
		const t = ++token;
		if (cover.target < 0.001) {
			phase = 'open';
			cover.set(1, { duration: 0 });
			return;
		}
		await waitForTimeout(bonusScreenAnimMs(GG_CURTAIN.holdMs));
		if (t !== token) return;
		phase = 'opening';
		progress.set(0, { duration: 0 });
		await progress.set(1, { duration: bonusScreenAnimMs(GG_CURTAIN.openMs) });
		if (t === token) {
			phase = 'open';
			cover.set(1, { duration: 0 });
		}
	};

	context.eventEmitter.subscribeOnMount({
		blackScreenFadeIn: close,
		blackScreenFadeOut: open,
		blackScreenCover: async ({ alpha, durationMs, easing }) => {
			if (phase !== 'closed') return;
			await cover.set(alpha, {
				duration: bonusScreenAnimMs(durationMs),
				easing: easing === 'inQuad' ? ggEaseInQuad : ggEaseOutCubic,
			});
		},
	});
</script>

{#if phase !== 'open' && cover.current > 0.001 && openness < 0.999}
	<!-- VA1 (Nov 17, law): a simple fade, no keyhole/iris. Same events, timings and eases as the
	     old GG curtain: closing fades to black, opening fades back in. -->
	{#if curtainArtKey}
		<Sprite
			key={curtainArtKey}
			x={curtainFit.x}
			y={curtainFit.y}
			width={curtainFit.width}
			height={curtainFit.height}
			anchor={curtainFit.anchor}
			tint={CURTAIN_ART_TINT}
			alpha={curtainAlpha}
			zIndex={zIndexes.blackScreen}
			eventMode="none"
		/>
	{:else}
		<Rectangle
			x={0}
			y={0}
			width={canvas.width}
			height={canvas.height}
			backgroundColor={GG_CURTAIN.color}
			alpha={curtainAlpha}
			zIndex={zIndexes.blackScreen}
			eventMode="none"
		/>
	{/if}
{/if}
