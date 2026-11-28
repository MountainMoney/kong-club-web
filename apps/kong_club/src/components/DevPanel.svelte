<script lang="ts">
	/**
	 * VA9 (Nov 19, law): a separate dev panel with clickable effect previews (like Maia's
	 * Mysteries) and a demo button for every bonus, so Ryan never has to force his way in.
	 * Shown with `?debug=true` in local / dev builds only (never in the Stake build).
	 */
	import {
		ANTICIPATION_STYLES,
		previewAnticipationStyle,
		setAnticipationStyle,
		stateAnticipationFx,
	} from '../game/anticipationFx.svelte';
	import {
		BONUS_ART_SETS,
		CARD_ART_SETS,
		setCardArt,
		setIntroCardArt,
		LOGO_SETS,
		setLogoArt,
		setPuffArt,
		stateBgArt,
		setBgArt,
		stateCardArt,
		stateIntroCardArt,
		stateLogoArt,
		statePuffArt,
	} from '../game/cardArt.svelte';
	import {
		previewForceAnticipationSpin,
		previewForceBonusHearSpin,
		previewForceBonusMadnessSpin,
		previewForceBonusSeeSpin,
		previewForceFeatureSpinBook,
		previewForceMysteryBook,
		previewForcePeakSpinBook,
	} from '../game/fxLabPreview';

	let open = $state(true);

	const DEMOS = [
		{ label: 'See No Evil', run: previewForceBonusSeeSpin },
		{ label: 'Hear No Evil', run: previewForceBonusHearSpin },
		{ label: 'Speak No Evil', run: previewForceBonusMadnessSpin },
		{ label: 'Mystery Bonus', run: previewForceMysteryBook },
		{ label: 'Feature Spin', run: previewForceFeatureSpinBook },
		{ label: 'Trifecta Spin', run: previewForcePeakSpinBook },
	];
</script>

<div class="kc-dev" class:collapsed={!open}>
	{#if !open}
		<button type="button" class="kc-dev__fab" onclick={() => (open = true)}>DEV</button>
	{:else}
		<header>
			<strong>KC Dev Panel</strong>
			<button type="button" onclick={() => (open = false)}>Hide</button>
		</header>

		<section>
			<h4>Anticipation look</h4>
			<p>Preview shows it on the last two reels. Click "Use" to keep it for real spins.</p>
			{#each ANTICIPATION_STYLES as style (style.id)}
				<div class="row" class:picked={stateAnticipationFx.style === style.id}>
					<div class="row__text">
						<b>{style.label}</b>
						<span>{style.blurb}</span>
					</div>
					<button type="button" onclick={() => previewAnticipationStyle(style.id)}>Preview</button>
					<button
						type="button"
						class:primary={stateAnticipationFx.style === style.id}
						onclick={() => setAnticipationStyle(style.id)}
					>
						{stateAnticipationFx.style === style.id ? 'In use' : 'Use'}
					</button>
				</div>
			{/each}
			<button type="button" class="wide" onclick={() => previewForceAnticipationSpin()}>
				Real tease spin (2+ scatters)
			</button>
		</section>

		<section>
			<h4>Bonus art</h4>
			<p>Bonus menu cards and intro heroes. Open the bonus menu to compare.</p>
			<div class="grid">
				{#each BONUS_ART_SETS as set (set)}
					<button
						type="button"
						class:primary={stateCardArt.set === set}
						onclick={() => setCardArt(set)}
					>
						{set === 'old' ? 'Old art' : set === '3' ? 'New style' : `Version ${set}`}
					</button>
				{/each}
			</div>
		</section>

		<section>
			<h4>Title cards</h4>
			<p>Title screen cards: new border 1 or 2 (flat art inside), or the old cards. Picking one reloads the game.</p>
			<div class="grid">
				{#each BONUS_ART_SETS as set (set)}
					<button
						type="button"
						class:primary={stateIntroCardArt.set === set}
						onclick={() => setIntroCardArt(set)}
					>
						{set === 'old' ? 'Old cards' : set === '3' ? 'New style' : `Border ${set}`}
					</button>
				{/each}
			</div>
		</section>

		<section>
			<h4>Background</h4>
			<p>New style: one still picture per mood. Old: the layered jungle with swaying trees.</p>
			<div class="grid">
				<button type="button" class:primary={stateBgArt.set !== 'old'} onclick={() => setBgArt('1')}>
					New style
				</button>
				<button type="button" class:primary={stateBgArt.set === 'old'} onclick={() => setBgArt('old')}>
					Old background
				</button>
			</div>
		</section>

		<section>
			<h4>Logo</h4>
			<p>The artist's Kong Club logo, AI logo 1 or 2, or the old Monkey Mayhem one. Picking one reloads the game.</p>
			<div class="grid">
				{#each LOGO_SETS as set (set)}
					<button type="button" class:primary={stateLogoArt.set === set} onclick={() => setLogoArt(set)}>
						{set === 'art' ? 'Artist logo' : set === 'old' ? 'Old logo' : `Logo ${set}`}
					</button>
				{/each}
			</div>
		</section>

		<section>
			<h4>Win puff</h4>
			<p>The puff when winning symbols clear. Applies on the next win.</p>
			<div class="grid">
				{#each CARD_ART_SETS as set (set)}
					<button type="button" class:primary={statePuffArt.set === set} onclick={() => setPuffArt(set)}>
						{set === 'old' ? 'Drawn puff' : `Puff ${set}`}
					</button>
				{/each}
			</div>
		</section>

		<section>
			<h4>Bonus demos</h4>
			<p>Plays a real book for that bonus on the demo balance.</p>
			<div class="grid">
				{#each DEMOS as demo (demo.label)}
					<button type="button" onclick={() => demo.run()}>{demo.label}</button>
				{/each}
			</div>
		</section>
	{/if}
</div>

<style>
	.kc-dev {
		position: fixed;
		top: 12px;
		left: 12px;
		z-index: 2147483646;
		width: min(270px, calc(100vw - 24px));
		max-height: calc(100vh - 24px);
		overflow: auto;
		font-family: system-ui, sans-serif;
		font-size: 11px;
		color: #f5f5f5;
		background: rgba(8, 14, 20, 0.96);
		border: 2px solid #4ade80;
		border-radius: 12px;
		padding: 10px;
		box-shadow: 0 10px 36px rgba(0, 0, 0, 0.65);
	}
	.kc-dev.collapsed {
		width: auto;
		padding: 0;
		background: transparent;
		border: none;
		box-shadow: none;
	}
	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 6px;
	}
	h4 {
		margin: 10px 0 2px;
		font-size: 12px;
		color: #4ade80;
	}
	p {
		margin: 0 0 6px;
		opacity: 0.75;
	}
	button {
		font: inherit;
		color: #f5f5f5;
		background: #1f2933;
		border: 1px solid #3b4a57;
		border-radius: 6px;
		padding: 4px 7px;
		cursor: pointer;
	}
	button:hover {
		border-color: #4ade80;
	}
	button.primary {
		background: #166534;
		border-color: #4ade80;
	}
	.kc-dev__fab {
		background: #166534;
		border: 2px solid #4ade80;
		font-weight: 700;
	}
	.row {
		display: flex;
		gap: 4px;
		align-items: center;
		padding: 4px;
		border-radius: 6px;
	}
	.row.picked {
		background: rgba(74, 222, 128, 0.12);
	}
	.row__text {
		flex: 1;
		display: flex;
		flex-direction: column;
	}
	.row__text span {
		opacity: 0.7;
		font-size: 10px;
	}
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 4px;
	}
	.wide {
		width: 100%;
		margin-top: 6px;
	}
</style>
