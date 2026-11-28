<script lang="ts">
	import { onMount } from 'svelte';
	import { OnMount } from 'components-shared';
	import { SECOND } from 'constants-shared/time';

	import { BOARD_DIMENSIONS, zIndexes } from '../game/constants';
	import { getContext } from '../game/context';
	import { stateAnticipationFx } from '../game/anticipationFx.svelte';
	import Anticipation from './Anticipation.svelte';
	import AnticipationFx from './AnticipationFx.svelte';
	import BoardContainer from './BoardContainer.svelte';

	const context = getContext();
	const hasAnticipation = $derived(
		context.stateGame.board.some((reel) => reel.reelState.anticipating),
	);

	/** Shared clock for every lit reel, so their pulses stay in step. */
	let now = $state(performance.now());
	let startedAt = $state(0);
	onMount(() => {
		let raf = 0;
		const tick = () => {
			now = performance.now();
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	const previewOn = $derived(now < stateAnticipationFx.previewUntil);
	const active = $derived(hasAnticipation || previewOn);
	$effect(() => {
		if (active && startedAt === 0) startedAt = performance.now();
		if (!active) startedAt = 0;
	});
	const t = $derived(startedAt ? (now - startedAt) / 1000 : 0);

	const litReels = $derived.by(() => {
		const lit = new Set<number>();
		for (const reel of context.stateGame.board) if (reel.reelState.anticipating) lit.add(reel.reelIndex);
		if (previewOn) for (const r of stateAnticipationFx.previewReels) lit.add(r);
		return lit;
	});

	const ALL_ROWS = Array.from({ length: BOARD_DIMENSIONS.y }, (_, row) => row);
	const NO_HOT = new Set<number>();

	/** Spotlight: everything but the lit reels dims. */
	const REELS = Array.from({ length: BOARD_DIMENSIONS.x }, (_, reel) => reel);
</script>

{#if hasAnticipation}
	<OnMount
		onmount={() => {
			context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_anticipation_start' });
			context.eventEmitter.broadcast({ type: 'soundLoop', name: 'sfx_anticipation' });
			context.eventEmitter.broadcast({
				type: 'soundFade',
				name: 'sfx_anticipation',
				from: 0,
				to: 1,
				duration: SECOND,
			});

			return () => {
				context.eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_anticipation' });
			};
		}}
	/>
{/if}

<BoardContainer zIndex={zIndexes.paylineWin}>
	{#if active && (previewOn ? stateAnticipationFx.previewStyle : stateAnticipationFx.style) === 'spotlight'}
		{#each REELS as reel (reel)}
			{#if !litReels.has(reel)}
				<AnticipationFx reelIndex={reel} rows={ALL_ROWS} hotRows={NO_HOT} style="dim" {t} />
			{/if}
		{/each}
	{/if}
	{#each context.stateGame.board as reel}
		{#if reel.reelState.anticipating}
			<Anticipation {reel} {t} oncomplete={() => (reel.reelState.anticipating = false)} />
		{/if}
	{/each}
	{#if previewOn && stateAnticipationFx.previewStyle !== 'bandit'}
		{#each stateAnticipationFx.previewReels as reelIndex (reelIndex)}
			<AnticipationFx
				{reelIndex}
				rows={ALL_ROWS}
				hotRows={NO_HOT}
				style={stateAnticipationFx.previewStyle}
				{t}
			/>
		{/each}
	{/if}
</BoardContainer>
