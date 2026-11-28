<script lang="ts">
	import { BOARD_DIMENSIONS } from '../game/constants';
	import type { Reel } from '../game/stateGame.svelte';
	import { stateAnticipationFx } from '../game/anticipationFx.svelte';
	import AnticipationFx from './AnticipationFx.svelte';

	type Props = {
		reel: Reel;
		/** Seconds since the board's tease started (shared clock from Anticipations). */
		t: number;
		oncomplete: () => void;
	};

	const props: Props = $props();

	let sawFallIn = $state(false);
	let done = $state(false);

	const incomingRows = $derived(props.reel.reelState.teaseIncomingRows ?? []);
	const motion = $derived(props.reel.reelState.motion);
	const highlightRows = $derived.by(() => {
		if (incomingRows.length) return incomingRows;
		if (motion === 'hanging') {
			return Array.from({ length: BOARD_DIMENSIONS.y }, (_, row) => row);
		}
		return [];
	});
	const incomingSet = $derived(new Set(incomingRows));

	$effect(() => {
		if (done) return;
		if (motion === 'fallingIn') sawFallIn = true;
		if (sawFallIn && motion === 'stopped') {
			done = true;
			props.oncomplete();
		}
	});
</script>

{#if highlightRows.length > 0 && stateAnticipationFx.style !== 'bandit'}
	<AnticipationFx
		reelIndex={props.reel.reelIndex}
		rows={highlightRows}
		hotRows={incomingSet}
		style={stateAnticipationFx.style}
		t={props.t}
	/>
{/if}
