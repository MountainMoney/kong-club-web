<script lang="ts">
	/**
	 * Nov 27 2026 (Ryan: match Maia's Mysteries, Audit 52 there): one themed card for every
	 * system message, in the buy-card look (dark card, gold rim, yellow button). It replaces the
	 * SDK error modal (which printed raw JSON to the player), the plain insufficient-balance card
	 * and the SDK autoplay notice. Wording follows the Trifecta system cards.
	 */
	import { stateModal } from 'state-shared';

	import { assetUrl } from '../../game/assetUrl';
	import { applySocialCopy } from '../../game/socialCopy';
	import '../ui/summit/summitType.css';

	type Card = { title: string; body: string; code?: string };

	const CARDS: Record<string, Card> = {
		funds: {
			title: 'INSUFFICIENT FUNDS',
			body: 'You do not have enough balance to place this bet. Lower the bet or add funds.',
		},
		session: {
			title: 'SESSION EXPIRED',
			body: 'Your session has ended. Please reload the game to keep playing.',
		},
		connection: {
			title: 'CONNECTION FAILED',
			body: 'We could not reach the game server. Check your connection and try again.',
		},
		betLimit: {
			title: 'BET LIMIT',
			body: 'This bet is outside your allowed limits. Please choose a different bet.',
		},
		unavailable: {
			title: 'GAME UNAVAILABLE',
			body: 'This game is not available in your location.',
		},
		roundOpen: {
			title: 'ROUND STILL OPEN',
			body: 'A round is still in progress. Please reload the game to finish it.',
		},
		lossLimit: {
			title: 'AUTOPLAY STOPPED',
			body: 'Your loss limit was reached.',
		},
		singleWin: {
			title: 'AUTOPLAY STOPPED',
			body: 'Your single win limit was reached.',
		},
		generic: {
			title: 'SOMETHING WENT WRONG',
			body: 'The round could not be completed. Please try again.',
		},
	};

	const textOf = (value: unknown): string => {
		if (typeof value === 'string') return value;
		if (value && typeof value === 'object') {
			const o = value as { error?: unknown; message?: unknown; code?: unknown };
			return [o.error, o.code, o.message].filter((v) => typeof v === 'string').join(' ');
		}
		return '';
	};

	/** RGS / playback error → which card. The raw text is never shown, only a short code. */
	const errorCard = (error: unknown): Card => {
		const text = textOf(error);
		const code = text.match(/ERR_[A-Z]+/)?.[0];
		const pick = (key: string): Card => ({ ...CARDS[key]!, code });
		if (code === 'ERR_IPB') return pick('funds');
		if (code === 'ERR_IS' || code === 'ERR_ATE') return pick('session');
		if (code === 'ERR_GLE') return pick('betLimit');
		if (code === 'ERR_LOC') return pick('unavailable');
		if (code === 'ERR_BE') return pick('roundOpen');
		if (/failed to fetch|networkerror|load failed|timeout/i.test(text)) return pick('connection');
		return pick('generic');
	};

	const card = $derived.by((): Card | null => {
		const modal = stateModal.modal;
		if (!modal) return null;
		if (modal.name === 'error') return errorCard(modal.error);
		if (modal.name === 'insufficientBalance') {
			const message = (modal as { message?: string }).message;
			return message ? { ...CARDS.funds!, body: message } : CARDS.funds!;
		}
		if (modal.name === 'autoSpinMessage') {
			if (modal.message === 'lossLimitReached') return CARDS.lossLimit!;
			if (modal.message === 'singleWinLimitReached') return CARDS.singleWin!;
			return CARDS.funds!;
		}
		return null;
	});

	const close = () => (stateModal.modal = null);
	const iconSrc = assetUrl('/assets/monkey/ui/character.png');
</script>

{#if card}
	<section class="kc-sys summit-ui-type" role="alertdialog" aria-modal="true" aria-label={card.title}>
		<div class="kc-sys__scrim"></div>
		<div class="kc-sys__card">
			<img class="kc-sys__icon" src={iconSrc} alt="" draggable="false" />
			<h2>{applySocialCopy(card.title)}</h2>
			<p>{applySocialCopy(card.body)}</p>
			{#if card.code}
				<small>{card.code}</small>
			{/if}
			<button type="button" onclick={close}>OK</button>
		</div>
	</section>
{/if}

<style>
	.kc-sys {
		position: fixed;
		inset: 0;
		z-index: 15000;
		display: grid;
		place-items: center;
		user-select: none;
	}

	.kc-sys__scrim {
		position: absolute;
		inset: 0;
		/* Dims darken, never see-through (Nov 9). */
		background: rgba(0, 0, 0, 0.62);
	}

	.kc-sys__card {
		position: relative;
		width: min(440px, calc(100vw - 32px));
		padding: 56px 26px 24px;
		border-radius: 14px;
		background: #17110b;
		border: 3px solid #ffd201;
		box-shadow: 0 6px 0 rgba(0, 0, 0, 0.45);
		color: #fff;
		text-align: center;
		font-family: 'Fredoka One', Inter, sans-serif;
	}

	.kc-sys__icon {
		position: absolute;
		left: 50%;
		top: 0;
		height: 96px;
		transform: translate(-50%, -52%);
		pointer-events: none;
	}

	.kc-sys__card h2 {
		margin: 0 0 12px;
		font-size: 24px;
		font-weight: 400;
		letter-spacing: 0.04em;
		color: #ffd201;
		text-shadow: var(--type-stroke-outside);
	}

	.kc-sys__card p {
		margin: 0 0 16px;
		font-family: Fredoka, 'Fredoka One', Inter, sans-serif;
		font-size: 16px;
		line-height: 1.4;
	}

	.kc-sys__card small {
		display: block;
		margin: -6px 0 14px;
		font-family: Inter, sans-serif;
		font-size: 11px;
		opacity: 0.55;
	}

	.kc-sys__card button {
		min-width: 150px;
		padding: 11px 20px;
		border: 0;
		border-radius: 8px;
		background: #ffd201;
		box-shadow: 0 3px 0 #a37f00;
		color: #17110b;
		font-family: 'Fredoka One', Inter, sans-serif;
		font-size: 17px;
		letter-spacing: 0.08em;
		cursor: pointer;
	}

	.kc-sys__card button:active {
		transform: translateY(2px);
		box-shadow: 0 1px 0 #a37f00;
	}
</style>
