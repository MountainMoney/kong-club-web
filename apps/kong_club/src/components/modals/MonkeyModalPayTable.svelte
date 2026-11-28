<script lang="ts">
	/**
	 * VA14 (Nov 27 2026, Ryan: "the Maia mystery game info looks better. A lot of this is outdated
	 * and needs to be fixed and looks sloppy"). Rebuilt on the layout the Maia's Mysteries session
	 * handed over: the game dims to plain black (no blur, no boxed panel), one centred column that
	 * scrolls as a whole, big gaps between sections, one font, grey body text and a single accent
	 * (the Trifecta green). Every number still comes from the game's own config and paytable.
	 */
	import type { Snippet } from 'svelte';

	import { OnHotkey } from 'components-shared';
	import { stateModal } from 'state-shared';

	import config from '../../game/config';
	import {
		clusterPayAtSize,
		SMALL_CLUSTER_TIERS,
		type SmallClusterPayTierValues,
	} from '../../game/clusterPaytable';
	import { buildKongClubGameRules } from '../../game/gameRulesContent';
	import { isSocialMode, paytableCopy, paytableModeLabel } from '../../game/socialCopy';
	import { shouldDisplayRtp } from '../../game/jurisdiction';
	import { assetUrl } from '../../game/assetUrl';
	import { logoFile } from '../../game/cardArt.svelte';

	type Props = {
		children: Snippet;
	};

	const props: Props = $props();
	const close = () => {
		stateModal.modal = null;
	};

	const symbolSrc = (key: string) => assetUrl(`/assets/sprites/monkeySymbols/${key}.png`);
	const logoSrc = $derived(assetUrl(`/assets/sprites/monkeySymbols/${logoFile()}`));
	const showRtp = $derived(shouldDisplayRtp());

	type PaySym = 'BA' | 'GR' | 'OR' | 'CO' | 'LE' | 'A' | 'K' | 'Q' | 'J' | 'T';
	const SYMBOL_NAMES: Record<PaySym, string> = {
		BA: 'Banana',
		GR: 'Grape',
		OR: 'Orange',
		CO: 'Coconut',
		LE: 'Lemon',
		A: 'Ace',
		K: 'King',
		Q: 'Queen',
		J: 'Jack',
		T: 'Ten',
	};
	const SYMBOL_TIERS: Record<PaySym, SmallClusterPayTierValues> = {
		BA: SMALL_CLUSTER_TIERS.top,
		GR: SMALL_CLUSTER_TIERS.high,
		OR: SMALL_CLUSTER_TIERS.high,
		CO: SMALL_CLUSTER_TIERS.mid,
		LE: SMALL_CLUSTER_TIERS.mid,
		A: SMALL_CLUSTER_TIERS.royals,
		K: SMALL_CLUSTER_TIERS.royals,
		Q: SMALL_CLUSTER_TIERS.royals,
		J: SMALL_CLUSTER_TIERS.royals,
		T: SMALL_CLUSTER_TIERS.royals,
	};
	/** Best symbol first, biggest cluster first. */
	const PAY_SYMBOLS: PaySym[] = ['BA', 'GR', 'OR', 'CO', 'LE', 'A', 'K', 'Q', 'J', 'T'];
	const PAY_TIERS: { label: string; size: number }[] = [
		{ label: '13+', size: 13 },
		{ label: '11-12', size: 11 },
		{ label: '9-10', size: 9 },
		{ label: '8', size: 8 },
		{ label: '7', size: 7 },
		{ label: '6', size: 6 },
		{ label: '5', size: 5 },
	];
	const pay = (sym: PaySym, size: number) => `${clusterPayAtSize(SYMBOL_TIERS[sym], size)}×`;

	/** "Name: what it does" copy split into a heading and a paragraph. */
	const entry = (keys: string[], copy: string) => {
		const cut = copy.indexOf(':');
		return cut < 0
			? { keys, name: copy, text: '' }
			: { keys, name: copy.slice(0, cut), text: copy.slice(cut + 1).trim() };
	};
	const specials = $derived([
		entry(['W'], paytableCopy('wild')),
		entry(['ST'], paytableCopy('scatter')),
		entry(['CB', 'CS', 'CG'], paytableCopy('levelUpTiles')),
		entry(['XM'], paytableCopy('multiPower')),
		entry(['CL'], paytableCopy('collectorPower')),
	]);

	const rules = $derived(buildKongClubGameRules());
	const isDisclaimer = (title: string) => title.toUpperCase().includes('DISCLAIMER');
	const isPays = (title: string) => /SYMBOL (PAYS|WINS)/i.test(title);
	const features = $derived(rules.filter((s) => !isDisclaimer(s.title) && !isPays(s.title)));
	const disclaimer = $derived(rules.filter((s) => isDisclaimer(s.title)));

	type ModeKey = keyof typeof config.betModes;
	const MODES: { key: ModeKey; name: string }[] = [
		{ key: 'base', name: paytableModeLabel('base') },
		{ key: 'ante_2', name: 'Ante 2×' },
		{ key: 'ante_3', name: 'Ante 3×' },
		{ key: 'ante_5', name: 'Ante 5×' },
		{ key: 'ante_10', name: 'Ante 10×' },
		{ key: 'feature_spin', name: paytableModeLabel('feature_spin') },
		{ key: 'peak_spin', name: paytableModeLabel('peak_spin') },
		{ key: 'bonus_see', name: paytableModeLabel('bonus_see') },
		{ key: 'bonus_hear', name: paytableModeLabel('bonus_hear') },
		{ key: 'bonus_mystery', name: paytableModeLabel('bonus_mystery') },
	];
	const modeRows = $derived(
		MODES.map(({ key, name }) => {
			const mode = config.betModes[key];
			return {
				key,
				name,
				cost: `${mode.cost.toLocaleString('en-US')}×`,
				rtp: `${(mode.rtp * 100).toFixed(2)}%`,
				max: `${mode.max_win.toLocaleString('en-US')}×`,
			};
		}),
	);
</script>

{#if stateModal.modal?.name === 'payTable'}
	<OnHotkey hotkey="Escape" onpress={close} />
	<section class="gi" aria-label="Kong Club game info" role="dialog" aria-modal="true">
		<button type="button" class="gi-close" aria-label="close game info" onclick={close}>
			<span aria-hidden="true">×</span>
		</button>
		<div class="gi-page">
			<header class="gi-head">
				<img class="gi-logo" src={logoSrc} alt="Kong Club" />
				<p class="gi-sub">{paytableCopy('intro')}</p>
			</header>

			<section class="gi-section">
				<h2>{paytableCopy('title')}</h2>
				<p class="gi-sub">
					{isSocialMode() ? 'Win' : 'Pay'} for a cluster of each size, as a multiple of the bet.
				</p>
				<div class="gi-pays">
					{#each PAY_SYMBOLS as sym (sym)}
						<div class="gi-pay">
							<img src={symbolSrc(sym)} alt="" />
							<h3>{SYMBOL_NAMES[sym]}</h3>
							<dl>
								{#each PAY_TIERS as tier (tier.label)}
									<dt>{tier.label}</dt>
									<dd>{pay(sym, tier.size)}</dd>
								{/each}
							</dl>
						</div>
					{/each}
				</div>
			</section>

			<section class="gi-section">
				<h2>SPECIAL SYMBOLS</h2>
				<div class="gi-entries">
					{#each specials as special (special.name)}
						<div class="gi-entry">
							<span class="gi-entry-art" aria-hidden="true">
								{#each special.keys as key (key)}
									<img src={symbolSrc(key)} alt="" />
								{/each}
							</span>
							<div>
								<h3>{special.name}</h3>
								<p>{special.text}</p>
							</div>
						</div>
					{/each}
				</div>
			</section>

			<section class="gi-section">
				<h2>FEATURES</h2>
				<div class="gi-rules">
					{#each features as section (section.title)}
						<div class="gi-rule">
							<h3>{section.title}</h3>
							{#each section.containers as block}
								{#if block.title}<h4>{block.title}</h4>{/if}
								<p>{block.text}</p>
							{/each}
						</div>
					{/each}
				</div>
			</section>

			<section class="gi-section">
				<h2>BET MODES</h2>
				<div class="gi-modes" class:gi-modes--no-rtp={!showRtp}>
					<div class="gi-mode gi-mode--head">
						<span>Mode</span>
						<span>Cost</span>
						{#if showRtp}<span>RTP</span>{/if}
						<span>Max win</span>
					</div>
					{#each modeRows as row (row.key)}
						<div class="gi-mode">
							<span class="gi-mode-name">{row.name}</span>
							<span data-label="Cost">{row.cost}</span>
							{#if showRtp}<span data-label="RTP">{row.rtp}</span>{/if}
							<span data-label="Max win">{row.max}</span>
						</div>
					{/each}
				</div>
			</section>

			<section class="gi-section gi-small">
				{#each disclaimer as section (section.title)}
					<h2>{section.title}</h2>
					{#each section.containers as block}
						<p>{block.text}</p>
					{/each}
				{/each}
				<div class="gi-footer">
					{@render props.children()}
				</div>
			</section>
		</div>
	</section>
{/if}

<style lang="scss">
	.gi {
		--accent: #a8da52;
		position: fixed;
		inset: 0;
		z-index: 15000;
		overflow-y: auto;
		overscroll-behavior: contain;
		-webkit-overflow-scrolling: touch;
		background: #000;
		color: #bdbdbd;
		font-family: Rubik, system-ui, sans-serif;
		font-weight: 600;
		font-size: clamp(14px, 1.05vw, 20px);
		line-height: 1.6;
		text-shadow: none;
		animation: gi-in 0.34s ease-out both;
	}

	@keyframes gi-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	.gi-close {
		position: fixed;
		right: max(16px, env(safe-area-inset-right));
		top: max(16px, env(safe-area-inset-top));
		z-index: 2;
		width: 44px;
		height: 44px;
		padding: 0;
		border: 2px solid #3a3a3a;
		border-radius: 8px;
		background: #1b1b1b;
		color: #fff;
		font: inherit;
		font-size: 28px;
		line-height: 1;
		cursor: pointer;
		display: grid;
		place-items: center;
	}

	.gi-page {
		width: min(1360px, 88vw);
		margin: 0 auto;
		padding: clamp(48px, 6vw, 96px) 0 clamp(64px, 8vw, 140px);
	}

	.gi-head {
		text-align: center;
	}

	.gi-logo {
		display: block;
		width: min(420px, 60vw);
		height: auto;
		margin: 0 auto clamp(16px, 2vw, 32px);
	}

	.gi-section {
		margin-top: clamp(56px, 7vw, 140px);
	}

	h2 {
		margin: 0 0 0.6em;
		text-align: center;
		color: #fff;
		font-weight: 800;
		font-size: clamp(24px, 2vw, 40px);
		line-height: 1.15;
		letter-spacing: 0.02em;
	}

	h3 {
		margin: 0 0 0.35em;
		color: #fff;
		font-weight: 800;
		font-size: inherit;
		text-transform: uppercase;
		letter-spacing: 0.03em;
	}

	h4 {
		margin: 0.8em 0 0.2em;
		color: var(--accent);
		font-weight: 800;
		font-size: inherit;
	}

	p {
		margin: 0;
		white-space: pre-line;
	}

	.gi-sub {
		max-width: 1000px;
		margin: 0 auto;
		text-align: center;
	}

	/* Pay table: five symbol cards across, two on phones. */
	.gi-pays {
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 56px 24px;
		margin-top: clamp(28px, 3vw, 56px);
	}

	.gi-pay {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	.gi-pay img {
		width: clamp(80px, 7.6vw, 150px);
		height: clamp(80px, 7.6vw, 150px);
		object-fit: contain;
		margin-bottom: 0.5em;
	}

	.gi-pay dl {
		display: grid;
		grid-template-columns: auto auto;
		column-gap: 0.9em;
		margin: 0.2em 0 0;
		font-variant-numeric: tabular-nums;
	}

	.gi-pay dt {
		text-align: right;
		color: var(--accent);
		font-weight: 800;
	}

	.gi-pay dd {
		margin: 0;
		text-align: left;
		color: #e6e6e6;
	}

	.gi-entries {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 48px 80px;
		margin-top: clamp(28px, 3vw, 56px);
	}

	.gi-entry {
		display: flex;
		gap: 20px;
		align-items: flex-start;
	}

	.gi-entry-art {
		flex: none;
		display: flex;
		align-items: center;
		min-width: clamp(64px, 5.4vw, 104px);
	}

	.gi-entry-art img {
		width: clamp(64px, 5.4vw, 104px);
		height: clamp(64px, 5.4vw, 104px);
		object-fit: contain;
	}

	/* A set of three (bronze, silver, gold) overlaps so it stays compact. */
	.gi-entry-art img + img {
		margin-left: calc(clamp(64px, 5.4vw, 104px) * -0.62);
	}

	.gi-rules {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 48px 80px;
		margin-top: clamp(28px, 3vw, 56px);
	}

	.gi-modes {
		max-width: 1000px;
		margin: clamp(28px, 3vw, 56px) auto 0;
	}

	.gi-mode {
		display: grid;
		grid-template-columns: 2fr 1fr 1fr 1fr;
		align-items: center;
		padding: 0.7em 0;
		border-bottom: 1px solid #262626;
		text-align: center;
		color: var(--accent);
		font-weight: 800;
		font-variant-numeric: tabular-nums;
	}

	.gi-modes--no-rtp .gi-mode {
		grid-template-columns: 2fr 1fr 1fr;
	}

	.gi-mode-name {
		text-align: left;
		color: #fff;
	}

	.gi-mode--head {
		color: #8a8a8a;
		font-size: 0.85em;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}

	.gi-mode--head span:first-child {
		text-align: left;
	}

	.gi-small {
		font-size: 0.85em;
		color: #8a8a8a;
		text-align: center;
	}

	.gi-small h2 {
		font-size: clamp(16px, 1.2vw, 22px);
	}

	.gi-footer {
		margin-top: 2em;
	}

	@media (max-width: 900px) {
		.gi-page {
			width: 92vw;
		}

		.gi-pays {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 40px 16px;
		}

		.gi-entries,
		.gi-rules {
			grid-template-columns: 1fr;
			gap: 36px;
		}

		.gi-mode--head {
			display: none;
		}

		.gi-mode {
			grid-template-columns: repeat(3, 1fr);
			row-gap: 0.2em;
		}

		.gi-modes--no-rtp .gi-mode {
			grid-template-columns: repeat(2, 1fr);
		}

		.gi-mode-name {
			grid-column: 1 / -1;
			text-align: center;
		}

		.gi-mode span[data-label]::before {
			content: attr(data-label);
			display: block;
			color: #8a8a8a;
			font-size: 0.75em;
			text-transform: uppercase;
			letter-spacing: 0.06em;
		}
	}
</style>
