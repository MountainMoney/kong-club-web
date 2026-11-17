<script lang="ts">
	import { Authenticate, LoadI18n } from 'components-shared';

	import Game from './Game.svelte';
	import messagesMap from '../i18n/messagesMap';
	import { initKongClubBetModes, normalizeAuthResumeBetState } from '../game/betModes';

	// The Trifecta site loader in app.html covers boot on every route. The old Stake Engine
	// template loader GIF was removed (Ryan, Nov 16 2026: no Stake template assets).
	initKongClubBetModes();
</script>

<Authenticate onAuthenticated={normalizeAuthResumeBetState}>
	<LoadI18n {messagesMap}>
		<Game />
	</LoadI18n>
</Authenticate>