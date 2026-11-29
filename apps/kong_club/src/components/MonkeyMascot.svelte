<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { SpineProvider, SpineTrack, Sprite } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { zIndexes } from '../game/constants';
	import { getMonkeyMascotLayout, isMonkeyMascotVisible, MONKEY_MASCOT } from '../game/kongClubLayout';
	import { FOOTBALL_PERFORMANCE } from '../game/performance';
	import { stateSummitTease } from '../game/summitTease.svelte';
	import { stateApp } from '../game/stateApp';
	import { spinWinOverlay } from '../game/spinWinOverlay.svelte';
	import {
		getMascotNudge,
		isFxLabActive,
		mascotClipLoops,
		setMascotClip,
		stateFxLab,
	} from '../game/fxLab.svelte';

	const context = getContext();
	const mainLayout = $derived(context.stateLayoutDerived.mainLayout());
	const canvasSizes = $derived(context.stateLayoutDerived.canvasSizes());
	const board = $derived(context.stateGameDerived.boardLayout());
	const portrait = $derived(canvasSizes.height > canvasSizes.width * 1.05);
	// Portrait needs the board to place the mascot under the grid. Without it the layout
	// falls back to the desktop stump seat, which lands on top of the board on phones.
	const visible = $derived(
		isMonkeyMascotVisible(context.stateLayoutDerived.layoutType()) && (!portrait || Boolean(board)),
	);
	const mascotLayout = $derived(getMonkeyMascotLayout(mainLayout, board, canvasSizes));
	/** Stump nudge seats the desktop pose. Portrait is centered in the pocket, like GG. */
	const seatNudge = $derived(portrait ? { x: 0, y: 0 } : MONKEY_MASCOT.spineNudge);
	const z = $derived(
		stateSummitTease.active
			? zIndexes.summitTeaseMascot
			: portrait
				? zIndexes.boardBorder + 15
				: zIndexes.mascot,
	);
	const RANDOM_IDLE_ODDS = 20;

	const spineReady = $derived(Boolean(stateApp.loadedAssets?.mmMascot));
	type LiveClip = 'idle' | 'randomidle' | 'celebration' | 'angry' | 'bananaphone';
	let liveClip = $state<LiveClip>('idle');
	/**
	 * VA14 (Nov 27 2026, Ryan: "we need to link up his animations to fit like reactions").
	 * The mascot plays one of his own clips when something happens, then goes back to idle:
	 * - celebration: a bonus triggers, the bar fills and a coin game starts, a BIG WIN or better
	 *   shows, and the bonus TOTAL WIN screen.
	 * - angry: two toucans land in the base game and the third does not come.
	 * - bananaphone: nobody has spun for a while.
	 * A new reaction replaces the one playing. Speed is the clip's own; nothing waits for it.
	 */
	const IDLE_PHONE_MS = 25000;
	let scatterLands = 0;
	let bonusJustTriggered = false;
	let idleTimer: ReturnType<typeof setTimeout> | undefined;
	// Nov 29 2026 (Ryan: "the count-up has broke the game"): this used to read and write `liveClip`
	// inside the big-win watcher below, so the watcher re-ran itself forever and froze the page the
	// moment a BIG WIN tier showed. `untrack` keeps the watcher from depending on `liveClip`.
	const react = (name: 'celebration' | 'angry' | 'bananaphone') =>
		untrack(() => {
			if (liveClip === name) liveClip = 'idle';
			queueMicrotask(() => (liveClip = name));
		});
	const armIdlePhone = () => {
		clearTimeout(idleTimer);
		idleTimer = setTimeout(() => {
			if (context.stateXstateDerived.isIdle() && liveClip === 'idle') react('bananaphone');
			armIdlePhone();
		}, IDLE_PHONE_MS);
	};
	$effect(() => {
		// Any change between idle and playing restarts the wait for the banana phone.
		context.stateXstateDerived.isIdle();
		armIdlePhone();
	});
	$effect(() => {
		if (spinWinOverlay.tier) react('celebration');
	});
	context.eventEmitter.subscribeOnMount({
		soundScatterCounterIncrease: () => {
			scatterLands += 1;
		},
		soundScatterCounterClear: () => {
			const landed = scatterLands;
			scatterLands = 0;
			// The intro event comes just after the reels stop, so judge the near miss a beat later.
			if (landed !== 2 || context.stateGame.gameType !== 'basegame') return;
			setTimeout(() => {
				if (!bonusJustTriggered) react('angry');
			}, 350);
		},
		freeSpinIntroShow: () => {
			bonusJustTriggered = true;
			setTimeout(() => (bonusJustTriggered = false), 2000);
			react('celebration');
		},
		monkeyBoardActivation: () => react('celebration'),
		freeSpinOutroShow: () => react('celebration'),
	});
	/** Lab clip buttons override idle. Default Idle still uses the live 1-in-20 roll. */
	const labDriving = $derived(isFxLabActive() && stateFxLab.mascotClip !== 'idle');
	const clip = $derived(labDriving ? stateFxLab.mascotClip : liveClip);
	const loop = $derived(labDriving ? mascotClipLoops(clip) : liveClip === 'idle');
	const nudge = $derived(getMascotNudge());
	/** Uniform scale from skeleton height only — do not set Spine width/height (that stretches). */
	const spineScale = $derived((mascotLayout.height / MONKEY_MASCOT.spineSize.h) * nudge.scale);
	const spineX = $derived(mascotLayout.x + seatNudge.x + nudge.x);
	const spineY = $derived(
		mascotLayout.y - MONKEY_MASCOT.spineBoundsMinY * spineScale + seatNudge.y + nudge.y,
	);

	const onClipComplete = {
		complete: (entry: { animation?: { name?: string | null } | null }) => {
			if (isFxLabActive() && stateFxLab.mascotClip !== 'idle') {
				if (!mascotClipLoops(stateFxLab.mascotClip)) setMascotClip('idle');
				return;
			}
			const name = entry.animation?.name;
			if (name && name !== 'idle') {
				// randomidle and every reaction play once, then he settles back to idle.
				if (name === liveClip) liveClip = 'idle';
				return;
			}
			if (name === 'idle' && Math.random() < 1 / RANDOM_IDLE_ODDS) liveClip = 'randomidle';
		},
	};

	onMount(() => {
		const ticker = context.stateApp.pixiApplication?.ticker;
		// Dev only: lets a console probe walk the scene (used to hunt symbols that blink out).
		if (import.meta.env.DEV) {
			(window as unknown as { __kcApp?: unknown }).__kcApp = context.stateApp.pixiApplication;
			// Loads the dev test hooks (window.__kcPlayBook) without the dev panel being open.
			void import('../game/fxLabPreview');
		}
		if (ticker) ticker.maxFPS = FOOTBALL_PERFORMANCE.maxFps;
		return () => clearTimeout(idleTimer);
	});
</script>

{#if visible}
	{#if spineReady}
		<SpineProvider
			key="mmMascot"
			x={spineX}
			y={spineY}
			scale={spineScale}
			zIndex={z}
		>
			<SpineTrack
				trackIndex={0}
				animationName={clip}
				loop={loop}
				timeScale={nudge.timeScale}
				listener={onClipComplete}
			/>
		</SpineProvider>
	{:else}
		<Sprite
			key="monkeyMascot"
			anchor={{ x: 0.5, y: 1 }}
			x={mascotLayout.x}
			y={mascotLayout.y}
			width={mascotLayout.width}
			height={mascotLayout.height}
			zIndex={z}
		/>
	{/if}
{/if}
