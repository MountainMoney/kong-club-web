<script lang="ts" module>
	import { SvelteMap } from 'svelte/reactivity';

	/**
	 * VA14 (Nov 28 2026, Ryan: "the appearing and disappearing bug is still there"). The board is
	 * drawn twice (a still layer and an animating layer), so every symbol has TWO copies of this
	 * component. Each copy used to keep its own "landing clip is playing" flag. The animating
	 * copy cleared its flag when the clip ended, but the still copy only learned that from its
	 * 250 ms safety timer, so for a quarter of a second neither layer drew the symbol (measured:
	 * 14 frames with no symbol after every landing). The flag is now shared by both copies,
	 * keyed by the reel symbol, so the still copy shows the symbol the moment the clip ends.
	 */
	const artLandings = new SvelteMap<object, number>();
	let artLandingSeq = 0;
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { Tween } from 'svelte/motion';
	import { cubicIn } from 'svelte/easing';

	import Symbol from './Symbol.svelte';
	import SymbolWrap from './SymbolWrap.svelte';
	import { getSymbolInfo, getSymbolX, getSymbolY } from '../game/utils';
	import {
		cellCoverKey,
		isCoinCellCovered,
		isPreCoinShrinkCell,
		PRE_COIN_SHRINK_MS,
		releaseCoinCellCover,
		stateCoinFeatureCover,
	} from '../game/coinFeatureCover.svelte';
	import { CLUSTER_CONNECT_SCALE_PEAK } from '../game/clusterConnectionTempo';
	import { stateClusterConnectMotion } from '../game/clusterConnectMotion.svelte';
	import { BOARD_DIMENSIONS, KC_LANDING_SECONDS, SYMBOL_SIZE } from '../game/constants';
	import { stateSpinSkip } from '../game/spinSkip.svelte';
	import { isTurboSpinHeld } from '../game/spinSpeed.svelte';
	import {
		SYMBOL_LAND_A4_ARM_ABOVE_PX,
		SYMBOL_LAND_A4_WINDOW_MS,
		symbolLandA4Envelope,
		symbolLandA4FootOffsetY,
		symbolLandA4Scale,
	} from '../game/symbolLandA4';
	import { scaleFeatureMs } from '../game/winPresentationTempo';
	import { darken } from '../game/ggUi/dim';
	import type { ReelSymbol } from '../game/stateGame.svelte';

	type Props = {
		reelIndex: number;
		reelSymbol: ReelSymbol;
	};

	const props: Props = $props();
	const homeRow = $derived(props.reelSymbol.symbolIndexOfBoard);
	const isPadding = $derived(homeRow < 0 || homeRow >= BOARD_DIMENSIONS.y);
	const homeY = $derived(getSymbolY(homeRow));
	const incomingFromAbove = $derived(
		!isPadding && props.reelSymbol.symbolY.current < homeY - 4,
	);
	const coinCovered = $derived(isCoinCellCovered(props.reelIndex, homeRow));
	const hideSitting = $derived(coinCovered);
	const symbolInfo = $derived(
		getSymbolInfo({ rawSymbol: props.reelSymbol.rawSymbol, state: props.reelSymbol.symbolState }),
	);
	const shrinkScale = new Tween(1);
	const shrinkAlpha = new Tween(1);
	const coverAlpha = $derived(hideSitting ? 0 : 1);
	const tileFlipX = $derived(
		stateCoinFeatureCover.flipScaleX[cellCoverKey(props.reelIndex, homeRow)],
	);
	let connectScale = $state(1);
	/** Cluster-win dim (Ryan: darken, not see-through). 1 = full brightness. */
	let linkBrightness = $state(1);
	let landScaleX = $state(1);
	let landScaleY = $state(1);
	let landFootY = $state(0);
	let landSquashArmed = false;
	let landSquashRaf = 0;
	/**
	 * Nov 28 2026 art pack: symbols with a `landing` clip play it when they reach their cell,
	 * in place of the code squash below (both together read as a double bounce).
	 */
	const artLanding = $derived(artLandings.has(props.reelSymbol));
	let artLandingTimer: ReturnType<typeof setTimeout> | undefined;
	const hasArtLanding = $derived(
		'animationEnd' in getSymbolInfo({ rawSymbol: props.reelSymbol.rawSymbol, state: 'land' }),
	);
	const stopArtLanding = () => {
		clearTimeout(artLandingTimer);
		artLandings.delete(props.reelSymbol);
	};
	/** State the art is drawn in: the reel's own state, or `land` while the landing clip plays. */
	const drawState = $derived(
		artLanding && props.reelSymbol.symbolState === 'static' ? 'land' : props.reelSymbol.symbolState,
	);

	const resetLandSquash = () => {
		landScaleX = 1;
		landScaleY = 1;
		landFootY = 0;
	};

	const stopLandSquash = () => {
		cancelAnimationFrame(landSquashRaf);
		landSquashRaf = 0;
		resetLandSquash();
	};

	const startLandSquash = () => {
		stopLandSquash();
		// VA15 (Nov 29 2026, Ryan: "we have the squish animation playing even though everything has a
		// tumble animation of its own"): no squish on landing, for any symbol.
		return;
		// Keep turbo / skip snappy; A4's 500 ms spring is the normal-speed land.
		if (stateSpinSkip.forceSkip || isTurboSpinHeld()) {
			return;
		}
		if (hasArtLanding) {
			stopArtLanding();
			const token = (artLandingSeq += 1);
			const symbol = props.reelSymbol;
			artLandings.set(symbol, token);
			// Safety net: the clip's own `complete` normally ends it. Only this landing is ended
			// (the other layer's copy may have started a newer one on the same symbol).
			artLandingTimer = setTimeout(() => {
				if (artLandings.get(symbol) === token) artLandings.delete(symbol);
			}, KC_LANDING_SECONDS * 1000 + 250);
			return;
		}
		const start = performance.now();
		const tick = () => {
			if (stateSpinSkip.forceSkip) {
				resetLandSquash();
				landSquashRaf = 0;
				return;
			}
			const tSec = (performance.now() - start) / 1000;
			if (tSec >= SYMBOL_LAND_A4_WINDOW_MS / 1000) {
				resetLandSquash();
				landSquashRaf = 0;
				return;
			}
			const { sx, sy } = symbolLandA4Scale(symbolLandA4Envelope(tSec));
			landScaleX = sx;
			landScaleY = sy;
			landFootY = symbolLandA4FootOffsetY(sy);
			landSquashRaf = requestAnimationFrame(tick);
		};
		tick();
	};

	onMount(() => () => {
		cancelAnimationFrame(landSquashRaf);
		clearTimeout(artLandingTimer);
		artLandings.delete(props.reelSymbol);
	});
	/**
	 * VA14 (Nov 27 2026, Ryan: "the symbols are flashing"): the board used to snap dark the
	 * moment a win showed, winners included, then snap back. Now the winners stay at full
	 * brightness and play the artist's win clip; the rest ease down and ease back.
	 */
	const OTHERS_BRIGHTNESS = 0.6;
	const DIM_EASE_MS = 180;
	let dimTarget = 1;
	let dimRaf = 0;
	const easeBrightness = (target: number) => {
		if (target === dimTarget) return;
		dimTarget = target;
		cancelAnimationFrame(dimRaf);
		if (stateSpinSkip.forceSkip) {
			linkBrightness = target;
			return;
		}
		const from = linkBrightness;
		const start = performance.now();
		const step = () => {
			const t = Math.min(1, (performance.now() - start) / DIM_EASE_MS);
			linkBrightness = from + (target - from) * (t * t * (3 - 2 * t));
			if (t < 1) dimRaf = requestAnimationFrame(step);
		};
		step();
	};
	onMount(() => () => cancelAnimationFrame(dimRaf));

	$effect(() => {
		const beat = stateClusterConnectMotion.byKey[`${props.reelIndex}:${homeRow}`];
		const others =
			stateClusterConnectMotion.epoch >= 0 &&
			Object.keys(stateClusterConnectMotion.byKey).length > 0;
		if (isPadding || !beat) {
			connectScale = 1;
			easeBrightness(others ? OTHERS_BRIGHTNESS : 1);
			return;
		}
		easeBrightness(1);

		let raf = 0;
		const tick = () => {
			if (stateSpinSkip.forceSkip || beat.duration <= 0) {
				connectScale = 1;
				return;
			}
			const t = Math.min(1, (performance.now() - beat.startedAt) / beat.duration);
			connectScale = 1 + (CLUSTER_CONNECT_SCALE_PEAK - 1) * Math.sin(t * Math.PI);
			if (t < 1) {
				raf = requestAnimationFrame(tick);
				return;
			}
			connectScale = 1;
		};
		tick();
		return () => cancelAnimationFrame(raf);
	});

	$effect(() => {
		if (isPadding) {
			landSquashArmed = false;
			stopLandSquash();
			return;
		}
		const y = props.reelSymbol.symbolY.current;
		if (y < homeY - SYMBOL_LAND_A4_ARM_ABOVE_PX) {
			landSquashArmed = true;
			stopLandSquash();
			stopArtLanding();
			return;
		}
		if (!landSquashArmed || y < homeY - 2) return;
		landSquashArmed = false;
		startLandSquash();
	});

	$effect(() => {
		if (isPadding) return;
		if (
			coinCovered &&
			props.reelSymbol.symbolY.current >= BOARD_DIMENSIONS.y * SYMBOL_SIZE
		) {
			releaseCoinCellCover(props.reelIndex, homeRow);
		}
	});

	$effect(() => {
		if (isPadding) return;
		if (incomingFromAbove) {
			shrinkScale.set(1, { duration: 0 });
			shrinkAlpha.set(1, { duration: 0 });
			return;
		}
		if (
			stateCoinFeatureCover.preCoinShrinkActive &&
			isPreCoinShrinkCell(props.reelIndex, props.reelSymbol.symbolIndexOfBoard)
		) {
			const duration = scaleFeatureMs(PRE_COIN_SHRINK_MS, 0);
			void shrinkScale.set(0, { duration, easing: cubicIn });
			void shrinkAlpha.set(0, { duration, easing: cubicIn });
			return;
		}
		if (shrinkScale.current <= 0.02 && shrinkAlpha.current <= 0.02) return;
		shrinkScale.set(1, { duration: 0 });
		shrinkAlpha.set(1, { duration: 0 });
	});
</script>

{#if !isPadding}
<SymbolWrap
	x={getSymbolX(props.reelIndex)}
	y={props.reelSymbol.symbolY.current + landFootY}
	scaleX={(tileFlipX ?? 1) * shrinkScale.current * connectScale * landScaleX}
	scaleY={shrinkScale.current * connectScale * landScaleY}
	alpha={shrinkAlpha.current * coverAlpha}
	tint={darken(linkBrightness)}
	animating={symbolInfo.type === 'spine' &&
		!('coin' in symbolInfo && symbolInfo.coin) &&
		(drawState === 'land' || drawState === 'win')}
>
	<Symbol
		state={drawState}
		rawSymbol={props.reelSymbol.rawSymbol}
		oncomplete={() => {
			if (artLanding) stopArtLanding();
			if (props.reelSymbol.symbolState === 'win') props.reelSymbol.oncomplete();
			if (props.reelSymbol.symbolState === 'land') props.reelSymbol.symbolState = 'static';
		}}
	/>
</SymbolWrap>
{/if}
