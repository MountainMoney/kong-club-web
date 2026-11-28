<script lang="ts">
	import { SpineProvider, SpineTrack, type SpineTrackProps } from 'pixi-svelte';
	import { stateBetDerived } from 'state-shared';

	import { getSymbolInfo } from '../game/utils';
	import { SYMBOL_SIZE } from '../game/constants';
	import { getSymbolSpineFit } from '../game/symbolSpriteLayout';

	type Props = {
		symbolInfo: ReturnType<typeof getSymbolInfo>;
		x?: number;
		y?: number;
		listener: SpineTrackProps['listener'];
		loop?: boolean;
	};

	const props: Props = $props();
	const info = $derived(props.symbolInfo);
	/** Nov 28 art pack symbols carry `fitKey`: match the still PNG's size and centre. */
	const fit = $derived('fitKey' in info ? getSymbolSpineFit(info.fitKey, info.sizeRatios) : null);
	const hold = $derived('hold' in info && info.hold);
	const animationName = $derived('animationName' in info ? info.animationName : '');
	const animationEnd = $derived('animationEnd' in info ? info.animationEnd : undefined);
</script>

{#if fit}
	<SpineProvider
		x={(props.x ?? 0) + fit.x}
		y={(props.y ?? 0) + fit.y}
		key={info.assetKey}
		scale={fit.scale}
	>
		{#if hold}
			<!-- Held still = the setup pose, with no clip. Frame 0 of `idle` shows the sparkle on coins. -->
		{:else if animationEnd !== undefined}
			<SpineTrack
				trackIndex={0}
				{animationName}
				loop={false}
				{animationEnd}
				timeScale={stateBetDerived.timeScale()}
				listener={props.listener}
			/>
		{:else}
			<SpineTrack
				trackIndex={0}
				{animationName}
				loop={props.loop}
				timeScale={stateBetDerived.timeScale()}
				listener={props.listener}
			/>
		{/if}
	</SpineProvider>
{:else}
	<SpineProvider
		x={props.x ?? 0}
		y={props.y ?? 0}
		key={info.assetKey}
		height={SYMBOL_SIZE * info.sizeRatios.height}
	>
		<SpineTrack
			loop={props.loop}
			trackIndex={0}
			{animationName}
			timeScale={stateBetDerived.timeScale()}
			listener={props.listener}
		/>
	</SpineProvider>
{/if}
