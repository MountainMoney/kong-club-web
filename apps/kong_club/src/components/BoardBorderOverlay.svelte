<script lang="ts">
	import { Container, SpineProvider, SpineTrack } from 'pixi-svelte';

	import { getContext } from '../game/context';
	import { zIndexes } from '../game/constants';
	import { getMonkeyUnifiedFrameLayout, MM_BORDER_ASSET } from '../game/kongClubLayout';

	const context = getContext();

	const board = $derived(context.stateGameDerived.boardLayout());
	const frameLayout = $derived(getMonkeyUnifiedFrameLayout(board));

	/**
	 * Nov 28 2026 art pack: the vine frame is a Spine (`idle`, swaying leaves).
	 * Its inner opening is fitted onto the opening the old border.png had, so symbols, wood and
	 * meter stay where they were. Openings measured through the centre at alpha >= 128.
	 */
	/** Old border.png opening, in its 1564x1194 canvas. */
	const OLD_OPENING = { x: 272, y: 211, w: 1013, h: 851 };
	/** New frame opening in skeleton units (y down), relative to the skeleton origin. */
	const NEW_OPENING = { x: -1533, y: -1243.4, w: 3022, h: 2419 };

	const fit = $derived.by(() => {
		const sx = frameLayout.width / MM_BORDER_ASSET.w;
		const sy = frameLayout.height / MM_BORDER_ASSET.h;
		const scaleX = (OLD_OPENING.w * sx) / NEW_OPENING.w;
		const scaleY = (OLD_OPENING.h * sy) / NEW_OPENING.h;
		const centreX = (OLD_OPENING.x + OLD_OPENING.w / 2 - frameLayout.anchor.x * MM_BORDER_ASSET.w) * sx;
		const centreY = (OLD_OPENING.y + OLD_OPENING.h / 2 - frameLayout.anchor.y * MM_BORDER_ASSET.h) * sy;
		return {
			scale: { x: scaleX, y: scaleY },
			x: centreX - (NEW_OPENING.x + NEW_OPENING.w / 2) * scaleX,
			y: centreY - (NEW_OPENING.y + NEW_OPENING.h / 2) * scaleY,
		};
	});
</script>

<!--
  Vine frame. Mount after symbols in Game.svelte.
  Stack: wood → symbols → this border → title.
-->
<Container x={frameLayout.x} y={frameLayout.y} zIndex={zIndexes.boardBorder}>
	<SpineProvider key="kcReelBorder" x={fit.x} y={fit.y} scale={fit.scale}>
		<SpineTrack trackIndex={0} animationName="idle" loop />
	</SpineProvider>
</Container>
