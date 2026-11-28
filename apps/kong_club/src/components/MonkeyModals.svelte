<script lang="ts">
	import type { Snippet } from 'svelte';

	import KcSystemPopup from './modals/KcSystemPopup.svelte';
	import ModalBetMenu from 'components-ui-html/src/components/ModalBetMenu.svelte';
	import MonkeyModalBuyBonus from './modals/MonkeyModalBuyBonus.svelte';
	import ModalAutoSpin from 'components-ui-html/src/components/ModalAutoSpin.svelte';
	import MonkeyModalPayTable from './modals/MonkeyModalPayTable.svelte';
	import ModalSettings from 'components-ui-html/src/components/ModalSettings.svelte';

	type Props = {
		version: Snippet;
	};

	const props: Props = $props();
</script>

<!-- Nov 27 2026: one themed card for errors, funds and autoplay notices (as in MM). -->
<KcSystemPopup />
<ModalBetMenu />
<MonkeyModalBuyBonus />
<ModalAutoSpin />
<MonkeyModalPayTable>
	{@render props.version()}
</MonkeyModalPayTable>
<ModalSettings />

<style lang="scss">
	:global(html) {
		font-size: 16px;
		@media screen and (max-width: 500px) {
			font-size: 50%;
		}
	}

	:global(.buy-bonus-screen) {
		position: fixed;
		z-index: 50;
	}
</style>
