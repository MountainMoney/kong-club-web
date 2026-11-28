<script lang="ts">
	import { onMount } from 'svelte';
	import { Container, Graphics, Sprite, Text } from 'pixi-svelte';
	import { BOOK_AMOUNT_MULTIPLIER } from 'constants-shared/bet';
	import { stateBet } from 'state-shared';

	import BoardContainer from './BoardContainer.svelte';
	import BoardMask from './BoardMask.svelte';
	import SymbolSpine from './SymbolSpine.svelte';
	import SymbolSprite from './SymbolSprite.svelte';
	import { BOARD_DIMENSIONS, SYMBOL_SIZE, zIndexes } from '../game/constants';
	import { roundCoinFace } from '../game/coinFacePools';
	import { COIN_ART, coinFaceDigitCount, coinFaceLabelOffset } from '../game/symbolSpriteLayout';
	import { getSymbolInfo, getSymbolX } from '../game/utils';
	import { stateGame } from '../game/stateGame.svelte';
	import { getContext } from '../game/context';
	import { eventEmitter } from '../game/eventEmitter';
	import { markCenterWinPopupShown } from '../game/bookEventHandlerMap';
	import {
		CENTER_WIN_COUNT_UP_MIN_MULTIPLIER,
		MAX_WIN_MULTIPLIER,
		capBookAmount,
		capPotToBoard,
		capWinMultiplier,
		isBoardAtMaxWin,
		leftoverCoinSum,
		maxWinBookAmount,
	} from '../game/winCountTier';
	import {
		coinFeatureGridItems,
		coinFeaturePaidTotal,
		coinOverlayLabel,
		ensurePrizesOnLitTiles,
		formatCoinFaceLabel,
		normalizeCoinFeatureItems,
	} from '../game/coinFeatureNormalize';
	import {
		beginCoinFeatureDim,
		clearCoinCellCover,
		stateCoinFeatureCover,
		completeHeldTileFade,
		isHeldBoardDismissActive,
		tryFinishHeldBoardDismiss,
		releaseCoinCellCover,
		setCoinCellCover,
	} from '../game/coinFeatureCover.svelte';
	import { playCoinSfx } from '../game/coinSfx';
	import { getLastTileLevels } from '../game/lastTileLevels';
	import { scaleFeatureMs } from '../game/winPresentationTempo';
	import {
		markFxLabPresenterReady,
		getActiveCoinFaceStyle,
		getCoinDigitLab,
		getCoinCharLab,
		isFxLabActive,
		stateFxLab,
	} from '../game/fxLab.svelte';
	import { ensurePrizeNumberFont } from '../game/introFont';
	import { COIN_FACE_FONT, PRIZE_NUMBER_WEIGHT } from '../game/prizeNumberFont';
	import { coinMetalForFace, tileLevelToCoinSymbol } from '../game/tileLevelVisual';
	import { isHeldFeatureBoardMode } from '../game/betModes';
	import { shouldRetireCoinView } from '../game/coinViewLifetime';
	import CoinFaceNumber from './CoinFaceNumber.svelte';
	import type { CoinFeatureItem } from '../game/typesBookEvent';
	import { stateSpinSkip } from '../game/spinSkip.svelte';

	type ActiveReveal = CoinFeatureItem & {
		key: string;
		/** VA7: when the blank disc fades in (whole round together). The flip starts at spawnAt. */
		loadAt?: number;
		spawnAt: number;
		pulseAt: number;
		/** Coin/pot sprite fades in place after its number bolts to the sack. */
		drainStart?: number;
		drainDelay?: number;
		hideLabel?: boolean;
		/** VA8: when a collected number starts fading back onto its coin after the win. */
		fadeBackAt?: number;
		/** Running sack total while numbers land (0 until first hit). */
		potShown?: number;
		/** MULTI: xN pops after hollow spawn + eye fade. */
		showMultiLabel?: boolean;
		multiLabelAt?: number;
		/** Hollow → green/yellow/red eye fade. */
		eyeTone?: 'green' | 'yellow' | 'red';
		eyeFadeAt?: number;
		/** Next face waiting for a distribute bolt to land. */
		pending?: CoinFeatureItem;
		/** False while the blank-coin wave is on; true after the face flip. */
		showFace?: boolean;
		/** When the face number may appear (staggered TL→BR after blank coins). */
		faceAt?: number;
		/** When this cell scales out after numbers have flown to the sack. */
		clearAt?: number;
		/** Exaggerated overshoot pop (MULTI xN, or a face that just got multiplied). */
		xnPop?: boolean;
	};

	type Motion = {
		x: number;
		y: number;
		scale: number;
		alpha: number;
		labelScale: number;
		labelAlpha?: number;
		eyeAlpha?: number;
		showLabel?: boolean;
		/** 0–1 horizontal flip. 1 after the tile has opened onto its face. */
		scaleX?: number;
		/** Result face (coin, clover, pot) is hidden through the first half of the flip. */
		showFaceArt?: boolean;
		/** VA7: draw the blank coin back (load-in and the first half of the flip). */
		back?: boolean;
	};

	type Bolt = {
		key: string;
		fromReel: number;
		fromRow: number;
		toReel: number;
		toRow: number;
		toX?: number;
		toY?: number;
		startAt: number;
		duration: number;
		label: string;
		tone: 'multi' | 'collect' | 'face';
		eyeTone?: 'green' | 'yellow' | 'red';
		/** Coin metal for face bolts using CoinFaceNumber. */
		symbol?: string;
		/** Leftover gather: fly into the board center. */
		arcToCenter?: boolean;
		ctrlX?: number;
		ctrlY?: number;
	};

	const context = getContext();
	/** Coin spawn + number sweep — top-left → bottom-right. */
	/** Matches the coin spine flip (`tongbi` / `yinbi` / `jinbi` are 0.533s). */
	const COIN_FLIP_MS = 620;
	/**
	 * Coin entrance over a STILL rank tile (Ryan 2026-11-09: tiles never flip or squash,
	 * on the opening reveal or on reruns). PLACEHOLDER until the animator's entrance is
	 * ready: swap this one function. `p` runs 0 → 1 over COIN_FLIP_MS, so the face /
	 * number timings keyed to that duration are unchanged.
	 */
	const coinEntrance = (
		p: number,
	): { scale: number; alpha: number; scaleX: number; showFaceArt: boolean; back: boolean } => {
		// VA7 (Nov 17, law): "It shouldn't pop the coins out. All the coins should load in and
		// then they should flip." The blank disc is already on the board (load-in phase), so the
		// entrance is a real flip: squash to edge-on, swap to the face, open back out.
		if (p <= 0) return { scale: 1, alpha: 1, scaleX: 1, showFaceArt: false, back: true };
		if (p >= 1) return { scale: 1, alpha: 1, scaleX: 1, showFaceArt: true, back: false };
		const firstHalf = p < 0.5;
		return {
			// VA13: a real turn. Eased so it winds up, snaps through edge-on and settles, with a lift.
			scale: 1 + 0.14 * Math.sin(Math.PI * p),
			alpha: 1,
			scaleX: Math.max(0.04, Math.abs(Math.cos(Math.PI * (p * p * (3 - 2 * p))))),
			showFaceArt: !firstHalf,
			back: firstHalf,
		};
	};
	/**
	 * VA8 (Nov 17, law): "all the coins should appear, not flip, but appear in a wave and then
	 * they all flip in a wave. And the multipliers don't flip." Each piece pops in on its own
	 * diagonal (coins as blank backs, clovers and pots already showing their face), the board
	 * holds, then only the coins flip TL → BR.
	 */
	const LOAD_IN_MS = 360;
	const APPEAR_WAVE_MS = 150;
	const LOAD_HOLD_MS = 600;
	/** VA8: collected numbers fade back onto their coins after the win. */
	const FADE_BACK_MS = 450;
	/** Only coins have a blank back to flip from. Clovers and pots just appear. */
	const flipsIn = (item: Pick<CoinFeatureItem, 'kind'>) => item.kind === 'coin';
	/**
	 * Appear wave then flip wave for a batch of new pieces starting at `start`. Returns each
	 * piece's loadAt / spawnAt and the raw (unpaced) span until the last coin starts flipping.
	 */
	const scheduleAppearThenFlip = (
		items: Array<Pick<CoinFeatureItem, 'reel' | 'row' | 'kind'>>,
		start: number,
	) => {
		const diags = items.map(waveIndex);
		const minDiag = diags.length ? Math.min(...diags) : 0;
		const maxDiag = diags.length ? Math.max(...diags) : 0;
		const appearSpan = (maxDiag - minDiag) * APPEAR_WAVE_MS + LOAD_IN_MS;
		const flipBase = start + pacedMs(appearSpan + LOAD_HOLD_MS);
		const coinDiags = items.filter(flipsIn).map(waveIndex);
		const coinMin = coinDiags.length ? Math.min(...coinDiags) : 0;
		const coinMax = coinDiags.length ? Math.max(...coinDiags) : 0;
		const at = (item: Pick<CoinFeatureItem, 'reel' | 'row' | 'kind'>) => {
			const loadAt = start + (waveIndex(item) - minDiag) * pacedMs(APPEAR_WAVE_MS);
			const spawnAt = flipsIn(item)
				? flipBase + (waveIndex(item) - coinMin) * pacedMs(WAVE_DIAG_MS)
				: loadAt + pacedMs(LOAD_IN_MS);
			return { loadAt, spawnAt };
		};
		const span = coinDiags.length
			? appearSpan + LOAD_HOLD_MS + (coinMax - coinMin) * WAVE_DIAG_MS
			: appearSpan;
		return { at, span };
	};
	/** VA2: a quicker, even top-left → bottom-right wave (was 150). */
	const WAVE_DIAG_MS = 150;
	const NUMBER_WAVE_MS = 130;
	const FACE_POP_MS = 340;
	const HOLD_AFTER_NUMBERS_MS = 450;
	const HOLD_AFTER_SPAWN_MS = 300;
	const EYE_FADE_MS = 300;
	const HOLD_AFTER_EYES_MS = 70;
	const HOLD_AFTER_XN_MS = 160;
	const XN_POP_MS = 360;
	/** Pot face ≥ 100×: overshoot, then slam back to rest. */
	const POT_SMACK_MS = 440;
	const POT_SMACK_MIN = 100;
	const HOLD_AFTER_MULTI_MS = 260;
	const HOLD_AFTER_UPDATE_MS = 1100;
	const VACUUM_MS = 420;
	const VACUUM_STAGGER_MS = 80;
	const CLEAR_MS = 220;
	const HOLD_AFTER_VACUUM_MS = 280;
	const HOLD_AFTER_MAX_WIN_POT_MS = 360;
	const HOLD_AFTER_COLLECT_MS = 640;
	/** After a 50×+ coin-feature win, leave the board up so the player can read it. */
	const HOLD_AFTER_BIG_WIN_BOARD_MS = 1800;
	const COLLECT_STAGGER_MS = 95;
	/** Leftover faces meet in the middle — hard 1s, not turbo-scaled. */
	const GATHER_MS = 800;
	const GATHER_FADE_START = 0.28;
	const GATHER_END_SCALE = 0.55;
	const GATHER_BEND = SYMBOL_SIZE * 0.55;
	const GATHER_CTRL_LIFT = SYMBOL_SIZE * 0.35;
	const GATHER_STAGGER_MS = 180;
	/** VA11: numbers lift off their coins in board order (Le Bandit: ~0.9 s first to last). */
	const GATHER_ORDER_STEP_MS = 110;
	const GATHER_ORDER_SPAN_MS = 900;
	const GATHER_DURATION_JITTER_MS = 140;
	const ROUND_GAP_MS = 220;
	const POP_MS = 520;
	const PULSE_MS = 280;
	const BOLT_MS = 260;
	const BOLT_STAGGER_MS = 50;
	const ADJACENT_8: Array<[number, number]> = [
		[-1, -1],
		[-1, 0],
		[-1, 1],
		[0, -1],
		[0, 1],
		[1, -1],
		[1, 0],
		[1, 1],
	];

	let activeReveals = $state<ActiveReveal[]>([]);
	/** VA2 sound hooks already fired this coin game (`flip:key`, `land:key`). */
	const sfxFired = new Set<string>();
	/** Reveal keys whose disc has finished its single flip. Shine waits on this. */
	let flipSettled = $state<Record<string, boolean>>({});
	/**
	 * Q7 (Ryan 2026-11-09): coins whose metal changed under a clover. They draw the new
	 * metal's landed face at once (no second flip). Placeholder; the animator owns the effect.
	 */
	let metalHeld = $state<Record<string, true>>({});
	/** Views that followed a reel leave. They must not snap onto the next symbol. */
	const ridingKeys = new Set<string>();
	const leaving = $derived(isHeldBoardDismissActive());
	let motions = $state<Record<string, Motion>>({});
	let bolts = $state<Bolt[]>([]);
	let boltMotions = $state<Record<string, Motion>>({});
	let hideTimer: ReturnType<typeof setTimeout> | undefined;
	let pendingWaits = new Set<() => void>();
	let raf = 0;
	let revealComplete: (() => void) | null = null;
	let runToken = 0;
	let fontReady = $state(false);
	let collectTotal = $state(0);
	let showCollectTotal = $state(false);
	/** Book coin-feature pay (pots + leftover coins). Overlay must count to this. */
	let featurePaidTotal = 0;
	/** One center count-up per reveal — MULTI/vacuum must not also fire leftover collect. */
	let winPresentedThisReveal = false;

	onMount(() => {
		void ensurePrizeNumberFont().then(() => {
			fontReady = true;
		});
	});

	const cellKey = (item: Pick<CoinFeatureItem, 'reel' | 'row'>) => `${item.reel}:${item.row}`;

	const coverWithPots = (positions: Array<{ reel: number; row: number }>) => {
		setCoinCellCover([
			...positions,
			...activeReveals
				.filter((reveal) => reveal.kind === 'collector')
				.map((reveal) => ({ reel: reveal.reel, row: reveal.row })),
		]);
	};

	const potCell = (item: Pick<CoinFeatureItem, 'kind'>) => item.kind === 'collector';

	const isDrained = (prev: ActiveReveal | undefined) =>
		!!prev && (prev.collected === true || prev.drainStart != null);

	const sameSittingClover = (
		item: Pick<CoinFeatureItem, 'kind' | 'reactivate'>,
		prev: ActiveReveal | undefined,
	) =>
		item.kind === 'multiplier' &&
		prev?.kind === 'multiplier' &&
		!item.reactivate &&
		!prev.collected &&
		prev.drainStart == null;

	const cloverVisuals = (
		item: Pick<CoinFeatureItem, 'kind' | 'reactivate'>,
		prev: ActiveReveal | undefined,
	) => {
		if (item.kind === 'multiplier' && isFxLabActive() && stateFxLab.forceShowPowerLabels) {
			return {
				showMultiLabel: true,
				multiLabelAt: prev?.multiLabelAt,
				eyeTone: prev?.eyeTone ?? ('green' as const),
				eyeFadeAt: prev?.eyeFadeAt,
			};
		}
		if (item.kind === 'multiplier' && !sameSittingClover(item, prev)) {
			return {
				showMultiLabel: false,
				multiLabelAt: undefined as number | undefined,
				eyeTone: undefined as ActiveReveal['eyeTone'],
				eyeFadeAt: undefined as number | undefined,
			};
		}
		return {
			showMultiLabel: prev?.showMultiLabel ?? false,
			multiLabelAt: prev?.multiLabelAt,
			eyeTone: prev?.eyeTone,
			eyeFadeAt: prev?.eyeFadeAt,
		};
	};

	const keepExistingPot = (item: CoinFeatureItem, prev: ActiveReveal | undefined) => {
		if (item.collected) return null;
		if (prev?.kind === 'collector' && !prev.collected && item.kind !== 'collector') return prev;
		return null;
	};

	const retainMissingPots = (
		next: ActiveReveal[],
		prevList: ActiveReveal[],
		collectedKeys?: Set<string>,
	) => {
		const occupied = new Set(next.map((reveal) => cellKey(reveal)));
		const gone = collectedKeys ?? new Set<string>();
		const missing = prevList.filter(
			(reveal) =>
				reveal.kind === 'collector' &&
				!reveal.collected &&
				!occupied.has(cellKey(reveal)) &&
				!gone.has(cellKey(reveal)),
		);
		return missing.length > 0 ? [...next, ...missing] : next;
	};

	const columnOrder = (
		a: Pick<CoinFeatureItem, 'reel' | 'row'>,
		b: Pick<CoinFeatureItem, 'reel' | 'row'>,
	) => a.reel - b.reel || a.row - b.row;

	/** VA9 (Nov 19, law): coins spawn "from top to bottom" — one wave step per row. */
	const waveIndex = (item: Pick<CoinFeatureItem, 'reel' | 'row'>) => item.row;

	const waveOrder = (
		a: Pick<CoinFeatureItem, 'reel' | 'row'>,
		b: Pick<CoinFeatureItem, 'reel' | 'row'>,
	) => waveIndex(a) - waveIndex(b) || a.reel - b.reel || a.row - b.row;

	const homePos = (reel: number, row: number) => ({
		x: getSymbolX(reel),
		y: (row + 0.5) * SYMBOL_SIZE,
	});

	const reelCellY = (reel: number, row: number) => {
		const symbol = stateGame.board[reel]?.reelState.symbols.find(
			(reelSymbol) => reelSymbol.symbolIndexOfBoard === row,
		);
		return symbol?.symbolY.current ?? homePos(reel, row).y;
	};

	const boardCenterPos = () => ({
		x: SYMBOL_SIZE * 3,
		y: SYMBOL_SIZE * 2.5,
	});

	const gatherUnitHash = (reel: number, row: number, salt: number) => {
		const n = ((reel + 1) * 73856093) ^ ((row + 1) * 19349663) ^ (salt * 83492791);
		return ((n >>> 0) % 1000) / 999;
	};

	const gatherControl = (from: { x: number; y: number }, to: { x: number; y: number }, reel: number, row: number) => {
		const dx = to.x - from.x;
		const dy = to.y - from.y;
		const len = Math.hypot(dx, dy) || 1;
		const px = -dy / len;
		const py = dx / len;
		const bend = (gatherUnitHash(reel, row, 1) * 2 - 1) * GATHER_BEND;
		const lift = (gatherUnitHash(reel, row, 2) * 2 - 1) * GATHER_CTRL_LIFT;
		return {
			x: (from.x + to.x) / 2 + px * bend,
			y: (from.y + to.y) / 2 + py * bend + lift,
		};
	};

	const isAdjacent8 = (a: { reel: number; row: number }, b: { reel: number; row: number }) =>
		ADJACENT_8.some(([dr, dc]) => a.reel + dr === b.reel && a.row + dc === b.row);

	const isPower = (item: CoinFeatureItem) =>
		item.kind === 'multiplier' || item.kind === 'collector' || item.kind === 'tier_shift';

	const displaySymbol = (item: CoinFeatureItem) => {
		if (item.symbol === 'CB' || item.symbol === 'CS' || item.symbol === 'CG') {
			return item.symbol;
		}
		return tileLevelToCoinSymbol(item.tileLevel) ?? 'CB';
	};
	/** VA7: blank back before the flip. Coins show their own metal; pots and clovers a gold disc. */
	const coinBackSymbol = (item: CoinFeatureItem): 'CB' | 'CS' | 'CG' =>
		item.kind === 'coin' ? displaySymbol(item) : 'CG';

	const faceNumberSymbol = (item: CoinFeatureItem & { eyeTone?: 'green' | 'yellow' | 'red' }) => {
		if (item.kind === 'multiplier') {
			const tone = item.eyeTone ?? multiEyeTone(item.value);
			return tone === 'yellow' ? 'XM_yellow' : tone === 'red' ? 'XM_red' : 'XM_green';
		}
		if (item.kind === 'collector') return 'CG';
		return displaySymbol(item);
	};

	const powerColors = (kind: CoinFeatureItem['kind']) => {
		if (kind === 'multiplier') return { fill: 0x1b5e20, stroke: 0x69f0ae, label: 0xffffff };
		if (kind === 'collector') return { fill: 0xe65100, stroke: 0xffe082, label: 0xfff4c2 };
		if (kind === 'tier_shift') return { fill: 0x6b3fd6, stroke: 0xd4b8ff, label: 0xf0e8ff };
		return { fill: 0x5a3a18, stroke: 0xffe066, label: 0xfff4c2 };
	};

	const collectorTotal = (item: CoinFeatureItem) =>
		item.resolvedValue ?? item.payout ?? item.displayValue ?? 0;

	const leftoverOnBoard = (
		items: Array<{
			kind?: string;
			collected?: boolean;
			pending?: { kind?: string; displayValue?: number; value?: number; payout?: number };
			displayValue?: number;
			value?: number;
			payout?: number;
		}> = activeReveals,
	) =>
		leftoverCoinSum(
			items.map((item) => {
				if (item.kind !== 'coin' || item.collected || !item.pending) return item;
				return { ...item, ...item.pending };
			}),
		);

	const capPotFace = (value: number, leftover = leftoverOnBoard()) => capPotToBoard(value, leftover);

	const potFaceOf = (
		item: {
			potShown?: number;
			resolvedValue?: number;
			payout?: number;
			displayValue?: number;
			value?: number;
		},
	) =>
		capWinMultiplier(
			roundCoinFace(
				Number(item.potShown ?? item.resolvedValue ?? item.payout ?? item.displayValue ?? item.value ?? 0) ||
					0,
			),
		);

	const withPotFace = <T extends Record<string, unknown>>(item: T, face: number) => {
		const n = capPotFace(face);
		return {
			...item,
			potShown: n,
			value: n,
			displayValue: n,
			resolvedValue: n,
			payout: n,
		};
	};

	const sittingPotMax = () =>
		activeReveals
			.filter((reveal) => reveal.kind === 'collector' && !reveal.collected)
			.reduce((max, reveal) => Math.max(max, potFaceOf(reveal)), 0);

	const leftoverAtCap = () => leftoverOnBoard() >= MAX_WIN_MULTIPLIER;

	const boardAtMaxWin = () => isBoardAtMaxWin(leftoverOnBoard(), sittingPotMax());

	/** 10k leftover path: same center gather as a normal end collect. */
	const collectTowardMaxWin = async (token: number) => playDefaultCollect(token);

	const isMaxWinPot = (value: number) => value >= MAX_WIN_MULTIPLIER;

	const presentSpinWinOnce = async (
		token: number,
		bookAmount: number,
		opts?: { amountOnly?: boolean },
	) => {
		if (token !== runToken || winPresentedThisReveal) return false;
		winPresentedThisReveal = true;
		markCenterWinPopupShown(bookAmount);
		await eventEmitter.broadcastAsync({
			type: 'spinWinPresent',
			totalWin: bookAmount,
			lines: [],
			...(opts?.amountOnly ? { lab: { amountOnly: true } } : {}),
		});
		return token === runToken;
	};

	const powerSpriteKey = (item: CoinFeatureItem & { potShown?: number }): 'XM' | 'CL' | 'CL_empty' | null => {
		if (item.kind === 'multiplier') return 'XM';
		if (item.kind === 'collector') {
			if (item.collected) return null;
			const total = item.potShown ?? collectorTotal(item);
			return total > 0 ? 'CL' : 'CL_empty';
		}
		return null;
	};

	/** 2/3/4 green · 5/10 yellow · 20 red. Easy to retune. */
	const multiEyeTone = (value: number): 'green' | 'yellow' | 'red' => {
		if (value >= 20) return 'red';
		if (value >= 5) return 'yellow';
		return 'green';
	};

	const multiEyeSpriteKey = (tone: 'green' | 'yellow' | 'red') =>
		tone === 'green' ? 'XM_green' : tone === 'yellow' ? 'XM_yellow' : 'XM_red';

	const labelFontSize = (label: string) => {
		if (label.length >= 5) return 20;
		if (label.length >= 4) return 24;
		if (label.length >= 3) return 30;
		if (label.length >= 2) return 36;
		return 42;
	};

	const potLabelFontSize = (label: string) => {
		if (label.length >= 5) return 26;
		if (label.length >= 4) return 32;
		if (label.length >= 3) return 40;
		if (label.length >= 2) return 48;
		return 56;
	};

	const coinFaceFont = $derived(fontReady ? COIN_FACE_FONT : 'Arial');
	const coinFacePreset = $derived(getActiveCoinFaceStyle());
	const coinArtNudge = $derived({
		x: COIN_ART.x + (isFxLabActive() ? stateFxLab.coinArtX : 0),
		y: COIN_ART.y + (isFxLabActive() ? stateFxLab.coinArtY : 0),
		scale: COIN_ART.scale * (isFxLabActive() ? stateFxLab.coinArtScale : 1),
	});
	const coinLabelNudge = (label: string) => {
		const sit = coinFaceLabelOffset(label);
		const lab = getCoinDigitLab(coinFaceDigitCount(label));
		const glyph = getCoinCharLab(label);
		return {
			x: sit.x + lab.x + glyph.x,
			y: sit.y + lab.y + glyph.y,
		};
	};

	/** Heads are not coin discs — do not apply COIN_ART sit. */
	const multiLabelNudge = () => ({ x: 0, y: 0 });

	const MULTI_SPRITE_SIZE = SYMBOL_SIZE * 0.92;
	const COLLECTOR_SPRITE_SIZE = SYMBOL_SIZE * 1.15;

	const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

	const easeInCubic = (t: number) => t * t * t;

	const easeInOutCubic = (t: number) =>
		t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

	const fadeFaceLabel = (elapsed: number, duration: number) => {
		const t = easeOutCubic(Math.min(1, Math.max(0, elapsed) / Math.max(1, duration)));
		return { scale: 0.72 + t * 0.28, alpha: t, done: elapsed >= duration };
	};

	/** Pot 100×+: number jumps out, then slams back onto the sack. */
	const smackPotLabel = (elapsed: number, duration: number) => {
		const t = Math.min(1, Math.max(0, elapsed) / Math.max(1, duration));
		const peak = 1.72;
		const trough = 0.86;
		const peakAt = 0.3;
		const smackAt = 0.72;
		let scale: number;
		if (t < peakAt) {
			scale = easeOutCubic(t / peakAt) * peak;
		} else if (t < smackAt) {
			const u = easeInCubic((t - peakAt) / (smackAt - peakAt));
			scale = peak + (trough - peak) * u;
		} else {
			const u = easeOutCubic((t - smackAt) / (1 - smackAt));
			scale = trough + (1 - trough) * u;
		}
		return {
			scale,
			alpha: Math.min(1, t / 0.08),
			done: elapsed >= duration,
		};
	};

	/** Recording 2026-08-24 + Le Bandit clover: xN overlaps neighbor cells, then settles. */
	const popXnLabel = (elapsed: number, duration: number, peak = 1.38) => {
		const t = Math.min(1, Math.max(0, elapsed) / Math.max(1, duration));
		const peakAt = 0.36;
		let scale: number;
		if (t < peakAt) {
			const u = t / peakAt;
			scale = easeOutCubic(u) * peak;
		} else {
			const u = (t - peakAt) / (1 - peakAt);
			scale = peak + (1 - peak) * easeInOutCubic(u);
		}
		return {
			scale,
			alpha: Math.min(1, t / 0.1),
			done: elapsed >= duration,
		};
	};
	const easeInOutQuad = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

	/**
	 * VA13 (Nov 22 2026, law): the coin round is "way too fast for base game". Every step
	 * (appear, flip, clover, collect, the holds between them) runs this much slower outside
	 * free spins. Turbo still shortens it through scaleFeatureMs.
	 */
	const BASE_GAME_COIN_SLOWDOWN = 1.8;
	const pacedMs = (ms: number) =>
		scaleFeatureMs(ms * (stateGame.gameType === 'freegame' ? 1 : BASE_GAME_COIN_SLOWDOWN), 0);

	const waitMs = (ms: number) =>
		new Promise<void>((resolve) => {
			const duration = pacedMs(ms);
			if (duration <= 0) {
				resolve();
				return;
			}
			let settled = false;
			const finish = () => {
				if (settled) return;
				settled = true;
				clearTimeout(id);
				pendingWaits.delete(finish);
				resolve();
			};
			const id = setTimeout(finish, duration);
			hideTimer = id;
			pendingWaits.add(finish);
		});

	const waitRawMs = (ms: number) =>
		new Promise<void>((resolve) => {
			if (ms <= 0) {
				resolve();
				return;
			}
			let settled = false;
			const finish = () => {
				if (settled) return;
				settled = true;
				clearTimeout(id);
				pendingWaits.delete(finish);
				resolve();
			};
			const id = setTimeout(finish, ms);
			hideTimer = id;
			pendingWaits.add(finish);
		});

	const flushWaits = () => {
		for (const finish of [...pendingWaits]) finish();
	};

	const clearRevealTimers = () => {
		flushWaits();
		clearTimeout(hideTimer);
		cancelAnimationFrame(raf);
	};

	const hiddenMotion = (reel: number, row: number): Motion => {
		const home = homePos(reel, row);
		return { x: home.x, y: home.y, scale: 0, alpha: 0, labelScale: 0, labelAlpha: 0, showLabel: false };
	};

	const prizeValue = (item: Pick<CoinFeatureItem, 'displayValue' | 'value' | 'payout'>) => {
		const n = Number(item.displayValue ?? item.value ?? item.payout ?? 0);
		return Number.isFinite(n) ? capWinMultiplier(Math.round(n * 100) / 100) : 0;
	};

	const spawnBurstFace = (item: Pick<CoinFeatureItem, 'kind' | 'displayValue' | 'value' | 'payout'> & { potShown?: number }) => {
		if (item.kind !== 'coin' && item.kind !== 'collector') return false;
		const n = item.kind === 'collector' ? potFaceOf(item) : prizeValue(item);
		return n >= 500;
	};

	const spawnFaceWaitMs = (items: Array<Parameters<typeof spawnBurstFace>[0]>) =>
		items.some(spawnBurstFace) ? XN_POP_MS : FACE_POP_MS;

	const releaseRevealWait = () => {
		stateSpinSkip.coinFeatureRunning = false;
		const complete = revealComplete;
		revealComplete = null;
		complete?.();
	};

	const finishReveal = () => {
		clearRevealTimers();
		activeReveals = [];
		motions = {};
		bolts = [];
		boltMotions = {};
		flipSettled = {};
		metalHeld = {};
		ridingKeys.clear();
		sfxFired.clear();
		collectTotal = 0;
		showCollectTotal = false;
		featurePaidTotal = 0;
		clearCoinCellCover();
		if (isHeldBoardDismissActive()) {
			// Freegame never fades plaques, so tileFadeActive would block tryFinish.
			if (stateGame.gameType === 'freegame') completeHeldTileFade();
			else tryFinishHeldBoardDismiss();
		}
		releaseRevealWait();
	};

	/**
	 * Overlay coins ride the reel leave — no second fall clock.
	 * VA2 (Nov 17, law): after the collect the coins "just spin away with the other symbols".
	 * Collected coins used to be dropped here, so they popped off and the symbols under them
	 * snapped back. Now every coin keeps its face and value and leaves with the reels, and its
	 * cell stays covered until it is gone.
	 */
	const beginHeldBoardFollowReel = () => {
		if (activeReveals.length === 0) {
			finishReveal();
			return;
		}
		bolts = [];
		boltMotions = {};
		setCoinCellCover(activeReveals.map((reveal) => ({ reel: reveal.reel, row: reveal.row })));
		for (const reveal of activeReveals) ridingKeys.add(reveal.key);
		ensureRaf();
	};

	/** After a 10k pot collect, only that pot stays numbered. */
	const keepMaxWinPotLabel = () => {
		activeReveals = activeReveals.map((reveal) => {
			if (reveal.kind === 'multiplier' || reveal.kind === 'tier_shift') return reveal;
			if (
				reveal.kind === 'collector' &&
				!reveal.collected &&
				isMaxWinPot(potFaceOf(reveal))
			) {
				return { ...reveal, hideLabel: false, showFace: true };
			}
			if (reveal.kind === 'coin' || reveal.kind === 'collector') {
				return { ...reveal, hideLabel: true };
			}
			return reveal;
		});
		bolts = [];
		boltMotions = {};
		ensureRaf();
	};

	const finishMaxWinAfterCollect = async (token: number) => {
		if (token !== runToken) return;
		keepMaxWinPotLabel();
		await waitMs(HOLD_AFTER_MAX_WIN_POT_MS);
		if (token !== runToken) return;
		const shown = await presentSpinWinOnce(token, maxWinBookAmount());
		if (!shown) return;
		await waitRawMs(HOLD_AFTER_BIG_WIN_BOARD_MS);
		if (token !== runToken) return;
		settleCollectedCoins({ maxWin: true });
	};

	const tickMotions = () => {
		const now = performance.now();
		const next: Record<string, Motion> = {};
		let animating = false;
		const dismissing = isHeldBoardDismissActive();
		const maskBottom = BOARD_DIMENSIONS.y * SYMBOL_SIZE;
		const clearedKeys: string[] = [];

		for (const reveal of activeReveals) {
			const home = homePos(reveal.reel, reveal.row);

			const riding = ridingKeys.has(reveal.key);
			if (riding || dismissing) {
				if (dismissing) ridingKeys.add(reveal.key);
				const y = reelCellY(reveal.reel, reveal.row);
				if (
					shouldRetireCoinView({
						riding: ridingKeys.has(reveal.key),
						dismissActive: dismissing,
						symbolY: y,
						homeY: home.y,
						maskBottom,
					})
				) {
					releaseCoinCellCover(reveal.reel, reveal.row);
					ridingKeys.delete(reveal.key);
					clearedKeys.push(reveal.key);
					continue;
				}
				next[reveal.key] = {
					x: home.x,
					y,
					scale: 1,
					scaleX: 1,
					showFaceArt: true,
					alpha: 1,
					// VA2: the value rides away with the coin.
					labelScale: 1,
					labelAlpha: 1,
					showLabel: true,
				};
				animating = true;
				continue;
			}

			if (reveal.clearAt != null) {
				const elapsed = now - reveal.clearAt;
				if (elapsed < 0) {
					next[reveal.key] = {
						x: home.x,
						y: home.y,
						scale: 1,
						scaleX: 1,
						showFaceArt: true,
						alpha: 1,
						labelScale: 0,
						showLabel: false,
					};
					animating = true;
					continue;
				}
				const t = Math.min(1, elapsed / pacedMs(CLEAR_MS));
				const e = easeInCubic(t);
				next[reveal.key] = {
					x: home.x,
					y: home.y,
					scale: 1 - e * 0.45,
					scaleX: 1,
					showFaceArt: true,
					alpha: 1 - e,
					labelScale: 0,
					showLabel: false,
				};
				if (t < 1) animating = true;
				continue;
			}

			if (reveal.drainStart != null) {
				const delay = reveal.drainDelay ?? 0;
				const elapsed = now - reveal.drainStart - delay;
				if (elapsed < 0) {
					next[reveal.key] = {
						x: home.x,
						y: home.y,
						scale: 1,
						scaleX: 1,
						showFaceArt: true,
						alpha: 1,
						labelScale: 0,
						showLabel: false,
					};
					animating = true;
					continue;
				}
				const t = Math.min(1, elapsed / pacedMs(CLEAR_MS));
				const e = easeInCubic(t);
				next[reveal.key] = {
					x: home.x,
					y: home.y,
					scale: 1 - e * 0.45,
					scaleX: 1,
					showFaceArt: true,
					alpha: 1 - e,
					labelScale: 0,
					showLabel: false,
				};
				if (t < 1) animating = true;
				continue;
			}

			const spawnElapsed = now - reveal.spawnAt;
			if (spawnElapsed < 0 && reveal.loadAt != null && now >= reveal.loadAt) {
				// VA8 appear: a soft pop in place. Coins show their blank back and wait for the
				// flip wave; clovers and pots appear already showing their face.
				if (!sfxFired.has(`appear:${reveal.key}`)) {
					sfxFired.add(`appear:${reveal.key}`);
					playCoinSfx(
						reveal.kind === 'collector' ? 'pot' : reveal.kind === 'multiplier' ? 'clover' : 'appear',
					);
				}
				const f = Math.min(1, (now - reveal.loadAt) / Math.max(1, pacedMs(LOAD_IN_MS)));
				// VA13 ("appear looks bad"): the coin grows from a dot and overshoots, fully solid.
				// Before it faded in from 55% size, which read as a soft blur.
				const back = f - 1;
				const pop = 1 + 2.7 * back ** 3 + 1.7 * back ** 2;
				next[reveal.key] = {
					x: home.x,
					y: home.y,
					scale: Math.max(0.02, pop),
					scaleX: 1,
					alpha: 1,
					labelScale: 0,
					showLabel: false,
					showFaceArt: !flipsIn(reveal),
					back: flipsIn(reveal),
				};
				animating = true;
				continue;
			}
			if (spawnElapsed < 0) {
				next[reveal.key] = {
					x: home.x,
					y: home.y,
					scale: 0,
					alpha: 0,
					labelScale: 0,
					showLabel: false,
				};
				animating = true;
				continue;
			}

			const popMs = pacedMs(POP_MS);
			const pulseMs = pacedMs(PULSE_MS);
			const flipDur = Math.max(1, pacedMs(COIN_FLIP_MS));
			const flipElapsed = now - reveal.spawnAt;
			if (flipElapsed >= 0 && flipsIn(reveal) && !sfxFired.has(`flip:${reveal.key}`)) {
				sfxFired.add(`flip:${reveal.key}`);
				playCoinSfx('flip');
			}
			// VA8: clovers and pots never flip.
			const flipP = !flipsIn(reveal)
				? 1
				: flipElapsed <= 0
					? 0
					: Math.min(1, flipElapsed / flipDur);
			const flipDone = flipP >= 1;
			const entrance = coinEntrance(flipP);
			const showFaceArt = entrance.showFaceArt;
			let scale = entrance.scale;
			if (
				flipDone &&
				reveal.pulseAt > reveal.spawnAt &&
				!(reveal.kind === 'multiplier' && reveal.powerResolved)
			) {
				const pulseElapsed = now - reveal.pulseAt;
				if (pulseElapsed >= 0 && pulseElapsed < pulseMs) {
					const pt = pulseElapsed / pulseMs;
					scale *= 1 + Math.sin(pt * Math.PI) * 0.18;
					animating = true;
				}
			}
			if (!flipDone) animating = true;

			const faceReady = reveal.showFace !== false && showFaceArt;
			// VA11: a coin's number rides the flip (glued to the face). Pots and clovers wait.
			const gluedCoin = reveal.kind === 'coin' && flipsIn(reveal);
			const labelOn =
				(flipDone || gluedCoin) && faceReady && (reveal.faceAt == null || now >= reveal.faceAt);
			if (labelOn && !sfxFired.has(`land:${reveal.key}`)) {
				sfxFired.add(`land:${reveal.key}`);
				playCoinSfx('land');
			}
			if (!labelOn) animating = true;

			let labelScale = 0;
			let labelAlpha = 0;
			if (reveal.kind === 'multiplier' && reveal.showMultiLabel && flipDone) {
				const labelAt = Math.max(reveal.multiLabelAt ?? reveal.spawnAt, reveal.spawnAt + flipDur);
				const labelElapsed = now - labelAt;
				const xnPopMs = pacedMs(XN_POP_MS);
				if (labelElapsed < 0) {
					animating = true;
				} else if (stateFxLab.forceShowPowerLabels) {
					labelScale = 1;
					labelAlpha = 1;
				} else {
					const popped = popXnLabel(labelElapsed, xnPopMs);
					labelScale = popped.scale;
					labelAlpha = popped.alpha;
					if (!popped.done) animating = true;
				}
			} else if (reveal.kind === 'collector') {
				if (!labelOn) {
					labelScale = 0;
					labelAlpha = 0;
				} else if (stateFxLab.forceShowPowerLabels) {
					labelScale = 1;
					labelAlpha = 1;
				} else {
					const labelElapsed = now - (reveal.faceAt ?? reveal.spawnAt);
					const faceValue = potFaceOf(reveal);
					if (labelElapsed < 0) {
						animating = true;
					} else if (faceValue >= POT_SMACK_MIN) {
						const popped = smackPotLabel(labelElapsed, pacedMs(POT_SMACK_MS));
						labelScale = popped.scale;
						labelAlpha = popped.alpha;
						if (!popped.done) animating = true;
					} else {
						const faded = fadeFaceLabel(labelElapsed, pacedMs(FACE_POP_MS));
						labelScale = faded.scale;
						labelAlpha = faded.alpha;
						if (!faded.done) animating = true;
					}
				}
			} else if (reveal.kind === 'coin') {
				if (!labelOn) {
					labelScale = 0;
					labelAlpha = 0;
				} else if (stateFxLab.forceShowPowerLabels) {
					labelScale = 1;
					labelAlpha = 1;
				} else {
					const labelElapsed = now - (reveal.faceAt ?? reveal.spawnAt);
					const faceValue = prizeValue(reveal);
					const burst = reveal.xnPop || faceValue >= 500;
					const popMs = pacedMs(burst ? XN_POP_MS : FACE_POP_MS);
					if (labelElapsed < 0) {
						animating = true;
					} else if (!burst && !reveal.xnPop && reveal.faceAt != null && reveal.faceAt <= reveal.spawnAt + flipDur) {
						// VA11: flipped-in number: no fade, no pop. It turns up with the coin.
						labelScale = 1;
						labelAlpha = 1;
					} else {
						const faded = burst
							? popXnLabel(labelElapsed, popMs)
							: fadeFaceLabel(labelElapsed, popMs);
						labelScale = faded.scale;
						labelAlpha = faded.alpha;
						if (!faded.done) animating = true;
					}
				}
			}

			// VA8 (Nov 17, law): "after the win, the coin should fade back in." Numbers that
			// flew to the middle come back with a plain fade instead of snapping on.
			if (
				reveal.fadeBackAt != null &&
				labelOn &&
				(reveal.kind === 'coin' || reveal.kind === 'collector')
			) {
				const back = now - reveal.fadeBackAt;
				const t = Math.min(1, Math.max(0, back) / Math.max(1, pacedMs(FADE_BACK_MS)));
				labelScale = 1;
				labelAlpha = t * t * (3 - 2 * t);
				if (t < 1) animating = true;
			}

			let eyeAlpha = 0;
			if (reveal.kind === 'multiplier' && reveal.eyeTone) {
				if (reveal.eyeFadeAt != null) {
					const eyeElapsed = now - reveal.eyeFadeAt;
					if (eyeElapsed < 0) {
						eyeAlpha = 0;
						animating = true;
					} else {
						const et = Math.min(1, eyeElapsed / pacedMs(EYE_FADE_MS));
						eyeAlpha = easeInOutQuad(et);
						if (et < 1) animating = true;
					}
				} else {
					eyeAlpha = 1;
				}
			}

			next[reveal.key] = {
				x: home.x,
				y: home.y,
				scale,
				scaleX: entrance.scaleX,
				showFaceArt,
				back: entrance.back,
				alpha: entrance.alpha,
				labelScale,
				labelAlpha,
				eyeAlpha,
				showLabel: labelOn,
			};
			if (flipDone) {
				flipSettled[reveal.key] = true;
			}
			if (spawnElapsed < popMs) animating = true;
		}

		const nextBolts: Record<string, Motion> = {};
		for (const bolt of bolts) {
			const from = homePos(bolt.fromReel, bolt.fromRow);
			const to =
				bolt.toX != null && bolt.toY != null
					? { x: bolt.toX, y: bolt.toY }
					: homePos(bolt.toReel, bolt.toRow);
			const elapsed = now - bolt.startAt;
			if (elapsed < 0) {
				nextBolts[bolt.key] = {
					x: from.x,
					y: from.y,
					scale: bolt.arcToCenter ? 1 : 0,
					alpha: bolt.arcToCenter ? 1 : 0,
					labelScale: 1,
				};
				animating = true;
				continue;
			}
			const t = Math.min(1, elapsed / bolt.duration);
			if (bolt.arcToCenter) {
				const e = easeInOutCubic(t);
				const ctrlX = bolt.ctrlX ?? (from.x + to.x) / 2;
				const ctrlY = bolt.ctrlY ?? (from.y + to.y) / 2;
				const one = 1 - e;
				const fade = t <= GATHER_FADE_START ? 0 : (t - GATHER_FADE_START) / (1 - GATHER_FADE_START);
				const shrink = easeInCubic(t);
				nextBolts[bolt.key] = {
					x: one * one * from.x + 2 * one * e * ctrlX + e * e * to.x,
					y: one * one * from.y + 2 * one * e * ctrlY + e * e * to.y,
					scale: 1 - shrink * (1 - GATHER_END_SCALE),
					alpha: 1 - fade,
					labelScale: 1,
				};
			} else {
				const e = easeInCubic(t);
				const midX = (from.x + to.x) / 2;
				const midY = (from.y + to.y) / 2 - SYMBOL_SIZE * 0.28;
				const one = 1 - e;
				nextBolts[bolt.key] = {
					x: one * one * from.x + 2 * one * e * midX + e * e * to.x,
					y: one * one * from.y + 2 * one * e * midY + e * e * to.y,
					scale: 0.85 + e * 0.25,
					alpha: t >= 1 ? 0 : 1,
					labelScale: 1,
				};
			}
			if (t < 1) animating = true;
		}

		const cover: { reel: number; row: number }[] = [];
		for (const reveal of activeReveals) {
			if (clearedKeys.includes(reveal.key)) continue;
			// VA8: cover the cell the moment its piece starts to appear. Covering only at the flip
			// let the board symbol show through the appearing disc for about half a second.
			if (now >= (reveal.loadAt ?? reveal.spawnAt)) cover.push({ reel: reveal.reel, row: reveal.row });
		}
		if (Object.keys(stateCoinFeatureCover.flipScaleX).length > 0) {
			stateCoinFeatureCover.flipScaleX = {};
		}
		setCoinCellCover(cover);

		motions = next;
		boltMotions = nextBolts;
		if (clearedKeys.length > 0) {
			activeReveals = activeReveals.filter((reveal) => !clearedKeys.includes(reveal.key));
		}
		if (dismissing && activeReveals.length === 0) {
			finishReveal();
			return;
		}
		if (animating || activeReveals.length > 0 || bolts.length > 0) {
			raf = requestAnimationFrame(tickMotions);
		}
	};

	const ensureRaf = () => {
		cancelAnimationFrame(raf);
		raf = requestAnimationFrame(tickMotions);
	};

	const restoreHeldFaceLabels = () => {
		const now = performance.now();
		activeReveals = activeReveals.map((reveal) =>
			reveal.kind !== 'coin' && reveal.kind !== 'collector'
				? reveal
				: {
						...reveal,
						hideLabel: false,
						drainStart: undefined,
						drainDelay: 0,
						clearAt: undefined,
						fadeBackAt: reveal.hideLabel ? now : reveal.fadeBackAt,
					},
		);
		bolts = [];
		boltMotions = {};
		ensureRaf();
	};

	/**
	 * VA7 (Nov 17, law): "the coins should stay afterwards ... shown the last preview until I
	 * spin them away". The finished coin board sits (values back on, cells still covered) and
	 * the next spin start sends it away with the reels (`heldBoardSpinAway`; turbo clears it).
	 */
	const settleCollectedCoins = (opts?: { maxWin?: boolean }) => {
		// After 25,000x only the capped pot keeps its number (leftovers never paid).
		if (!opts?.maxWin) restoreHeldFaceLabels();
		setCoinCellCover(activeReveals.map((reveal) => ({ reel: reveal.reel, row: reveal.row })));
		releaseRevealWait();
	};

	/** After 25,000×, only the capped pot stays numbered. Leftovers never paid. */
	const hideNonMaxWinPayLabels = () => {
		const maxPot = activeReveals.find(
			(reveal) =>
				reveal.kind === 'collector' &&
				!reveal.collected &&
				isMaxWinPot(potFaceOf(reveal)),
		);
		activeReveals = activeReveals.map((reveal) => {
			if (reveal.kind !== 'coin' && reveal.kind !== 'collector') return reveal;
			if (
				maxPot &&
				reveal.kind === 'collector' &&
				reveal.reel === maxPot.reel &&
				reveal.row === maxPot.row
			) {
				return { ...reveal, hideLabel: false, showFace: true };
			}
			return { ...reveal, hideLabel: true };
		});
		bolts = [];
		boltMotions = {};
		ensureRaf();
	};

	const spawnItems = async (
		roundItems: CoinFeatureItem[],
		token: number,
		opts?: { append?: boolean },
	): Promise<number> => {
		if (token !== runToken || roundItems.length === 0) return 0;

		const append = opts?.append === true;
		const potKeys = new Set(
			activeReveals
				.filter((reveal) => reveal.kind === 'collector' && !reveal.collected)
				.map((reveal) => cellKey(reveal)),
		);
		const sittingCoinKeys = new Set(
			activeReveals
				.filter(
					(reveal) =>
						(reveal.kind === 'coin' || reveal.kind === 'collector') && !reveal.collected,
				)
				.map((reveal) => cellKey(reveal)),
		);
		const ordered = [...roundItems].filter((item) => {
			if (potKeys.has(cellKey(item)) && item.kind !== 'collector') return false;
			if (item.kind === 'collector' && potKeys.has(cellKey(item))) return false;
			if (append && sittingCoinKeys.has(cellKey(item))) return false;
			return true;
		})
			.sort(waveOrder);
		const loadTime = performance.now() + pacedMs(60);
		const freezeSit = isFxLabActive() && stateFxLab.forceShowPowerLabels;
		// VA8: pieces appear in a wave, hold, then only the coins flip in a wave.
		const schedule = scheduleAppearThenFlip(ordered, loadTime);
		const spawned: ActiveReveal[] = ordered.map((item) => {
			const timing = freezeSit ? { loadAt: loadTime, spawnAt: loadTime } : schedule.at(item);
			const at = timing.spawnAt;
			const isCoin = item.kind === 'coin';
			const isPot = item.kind === 'collector';
			return {
				...item,
				key: `${cellKey(item)}:r${item.round ?? 1}`,
				loadAt: timing.loadAt,
				spawnAt: at,
				pulseAt: at,
				eyeTone: freezeSit && item.kind === 'multiplier' ? multiEyeTone(item.value) : undefined,
				// Clover value stays hidden through the flip; revealOneMulti pops it on that
				// clover's own multi round, one at a time (FX Lab forced labels excepted).
				showMultiLabel: item.kind === 'multiplier' && freezeSit,
				multiLabelAt: item.kind === 'multiplier' && freezeSit ? at : undefined,
				showFace: true,
				// VA11 (Nov 22, law): the number is on the face that turns up (Le Bandit), so it is
				// ready at the flip's midpoint, not after the flip.
				faceAt: isCoin
					? at + (freezeSit ? 0 : pacedMs(COIN_FLIP_MS) / 2)
					: isPot
						? at
						: undefined,
				...(isPot ? { potShown: 0 } : {}),
			};
		});

		activeReveals = append ? [...activeReveals, ...spawned] : spawned;
		activeReveals = activeReveals.map((reveal) =>
			reveal.kind !== 'coin' && reveal.showFace === false
				? { ...reveal, showFace: true }
				: reveal,
		);
		motions = {
			...(append ? motions : {}),
			...Object.fromEntries(spawned.map((r) => [r.key, hiddenMotion(r.reel, r.row)])),
		};
		ensureRaf();

		return freezeSit ? 0 : schedule.span;
	};

	const revealFaces = async (token: number) => {
		if (token !== runToken) return;
		const pending = activeReveals.filter(
			(reveal) => reveal.showFace === false && reveal.kind === 'coin',
		);
		if (pending.length === 0) {
			return;
		}
		const minDiag = pending.reduce((min, item) => Math.min(min, waveIndex(item)), Infinity);
		const maxDiag = pending.reduce((max, item) => Math.max(max, waveIndex(item)), 0);
		const now = performance.now();
		const waveStep = pacedMs(NUMBER_WAVE_MS);
		activeReveals = activeReveals.map((reveal) => {
			if (reveal.kind !== 'coin' || reveal.showFace !== false) return reveal;
			const waveAt = Number.isFinite(minDiag)
				? now + (waveIndex(reveal) - minDiag) * waveStep
				: now;
			const faceAt = Math.max(waveAt, reveal.spawnAt + pacedMs(COIN_FLIP_MS));
			return { ...reveal, showFace: true, faceAt };
		});
		motions = Object.fromEntries(
			activeReveals.map((reveal) => {
				const prev = motions[reveal.key] ?? hiddenMotion(reveal.reel, reveal.row);
				if (reveal.kind === 'coin' && reveal.faceAt != null) {
					return [reveal.key, { ...prev, labelScale: 0, showLabel: false }];
				}
				return [reveal.key, prev];
			}),
		);
		ensureRaf();
		await waitMs(
			Math.max(0, maxDiag - minDiag) * NUMBER_WAVE_MS +
				spawnFaceWaitMs(pending) +
				HOLD_AFTER_NUMBERS_MS,
		);
	};

	const revealOneMulti = async (
		head: Pick<CoinFeatureItem, 'reel' | 'row' | 'value'>,
		token: number,
	) => {
		if (token !== runToken) return;
		const current = activeReveals.find(
			(reveal) =>
				reveal.kind === 'multiplier' &&
				reveal.reel === head.reel &&
				reveal.row === head.row,
		);
		if (!current) return;

		if (!current.eyeTone) {
			const now = performance.now();
			activeReveals = activeReveals.map((reveal) => {
				if (reveal.reel !== head.reel || reveal.row !== head.row || reveal.kind !== 'multiplier') {
					return reveal;
				}
				return {
					...reveal,
					eyeTone: multiEyeTone(reveal.value),
					eyeFadeAt: now,
				};
			});
			ensureRaf();
			await waitMs(EYE_FADE_MS + HOLD_AFTER_EYES_MS);
			if (token !== runToken) return;
		}

		const afterEyes = activeReveals.find(
			(reveal) =>
				reveal.kind === 'multiplier' &&
				reveal.reel === head.reel &&
				reveal.row === head.row,
		);
		if (afterEyes && !afterEyes.showMultiLabel) {
			const now = performance.now();
			activeReveals = activeReveals.map((reveal) => {
				if (reveal.reel !== head.reel || reveal.row !== head.row || reveal.kind !== 'multiplier') {
					return reveal;
				}
				return { ...reveal, showMultiLabel: true, multiLabelAt: now };
			});
			ensureRaf();
			await waitMs(XN_POP_MS + HOLD_AFTER_XN_MS);
		}
	};

	const spawnRound = async (
		roundItems: CoinFeatureItem[],
		token: number,
		opts?: { append?: boolean },
	) => {
		if (token !== runToken) return;

		coverWithPots(
			[...activeReveals, ...roundItems].map((item) => ({ reel: item.reel, row: item.row })),
		);

		const append = opts?.append === true;

		if (roundItems.length > 0) {
			const spawnSpan = await spawnItems(roundItems, token, { append });
			if (token !== runToken) return;
			await waitMs(
				60 + spawnSpan + COIN_FLIP_MS + spawnFaceWaitMs(roundItems) + HOLD_AFTER_NUMBERS_MS,
			);
			if (token !== runToken) return;
		}

		await waitMs(HOLD_AFTER_SPAWN_MS);
	};

	const playVacuumRound = async (roundItems: CoinFeatureItem[], token: number) => {
		if (token !== runToken) return;

		const now = performance.now();
		const prevByKey = new Map(activeReveals.map((r) => [cellKey(r), r]));
		const uncollectedPots = roundItems
			.filter((item) => item.kind === 'collector' && !item.collected)
			.sort(columnOrder);
		const justCollected = uncollectedPots.filter((item) => {
			const prev = prevByKey.get(cellKey(item));
			if (!item.powerResolved) return false;
			if (!prev || prev.kind !== 'collector') return true;
			if (!prev.powerResolved) return true;
			const prevFace = Number(prev.potShown ?? prev.displayValue ?? prev.value ?? 0);
			const nextFace = Number(item.displayValue ?? item.value ?? 0);
			return prevFace !== nextFace;
		});
		const pot = justCollected[0] ?? uncollectedPots[0] ?? null;
		if (!pot) return;

		const sucked = roundItems
			.filter((item) => {
				if (!item.collected) return false;
				if (item.kind !== 'coin' && item.kind !== 'collector') return false;
				const prev = prevByKey.get(cellKey(item));
				return !prev?.collected;
			})
			.sort(waveOrder);

		const flyMinDiag = sucked.reduce((min, item) => Math.min(min, waveIndex(item)), Infinity);

		activeReveals = roundItems.map((item) => {
			const prev = prevByKey.get(cellKey(item));
			const lockedPot = keepExistingPot(item, prev);
			if (lockedPot) return lockedPot;
			const isActingPot =
				item.kind === 'collector' &&
				item.reel === pot.reel &&
				item.row === pot.row &&
				!item.collected;
			const vacuumIndex = sucked.findIndex(
				(c) => c.reel === item.reel && c.row === item.row,
			);
			const isSucked = vacuumIndex >= 0;

			if (isActingPot) {
				const onScreen = prev ? potFaceOf(prev) : 0;
				return withPotFace(
					{
						...item,
						key: prev?.key ?? `${cellKey(item)}:r${item.round ?? 1}`,
						symbol: item.symbol ?? prev?.symbol,
						tileLevel: item.tileLevel ?? prev?.tileLevel,
						spawnAt: prev?.spawnAt ?? now,
						faceAt: prev?.faceAt,
						pulseAt: prev?.pulseAt ?? now,
						showMultiLabel: prev?.showMultiLabel,
						multiLabelAt: prev?.multiLabelAt,
						eyeTone: prev?.eyeTone,
						eyeFadeAt: prev?.eyeFadeAt,
						showFace: true,
						hideLabel: false,
					},
					onScreen,
				);
			}

			return {
				...item,
				key: prev?.key ?? `${cellKey(item)}:r${item.round ?? 1}`,
				spawnAt: prev?.spawnAt ?? now,
				pulseAt: prev?.pulseAt ?? now,
				showMultiLabel:
					item.kind === 'multiplier'
						? isFxLabActive() && stateFxLab.forceShowPowerLabels
							? true
							: false
						: (prev?.showMultiLabel ?? false),
				multiLabelAt: prev?.multiLabelAt,
				eyeTone: prev?.eyeTone,
				eyeFadeAt: prev?.eyeFadeAt,
				showFace: prev?.showFace ?? true,
				collected: isSucked ? false : item.collected,
				hideLabel: isSucked,
				drainStart: isSucked ? undefined : prev?.drainStart,
				drainDelay: isSucked ? 0 : prev?.drainDelay,
			};
		});
		const suckedKeys = new Set(sucked.map((item) => cellKey(item)));
		activeReveals = retainMissingPots(activeReveals, [...prevByKey.values()], suckedKeys);

		bolts = sucked
			.map((sourceItem) => {
				const prev = prevByKey.get(cellKey(sourceItem));
				const source = prev
					? { ...prev, collected: false }
					: { ...sourceItem, collected: false };
				const amount =
					source.kind === 'collector'
						? potFaceOf(source)
						: capWinMultiplier(roundCoinFace(Number(source.displayValue ?? source.value ?? 0) || 0));
				if (amount <= 0) return null;
				return {
					key: `suck:${cellKey(sourceItem)}`,
					fromReel: sourceItem.reel,
					fromRow: sourceItem.row,
					toReel: pot.reel,
					toRow: pot.row,
					startAt:
						now +
						(Number.isFinite(flyMinDiag)
							? (waveIndex(sourceItem) - flyMinDiag) * pacedMs(NUMBER_WAVE_MS)
							: 0),
					duration: pacedMs(VACUUM_MS),
					label: formatCoinFaceLabel(amount),
					tone: 'face' as const,
					symbol: displaySymbol(source),
				};
			})
			.filter((bolt): bolt is NonNullable<typeof bolt> => bolt != null);

		coverWithPots(roundItems.map((item) => ({ reel: item.reel, row: item.row })));
		ensureRaf();

		const prevPot = prevByKey.get(cellKey(pot));
		let running = prevPot ? potFaceOf(prevPot) : 0;

		if (sucked.length > 0) {
			playCoinSfx('collect');
			await waitMs(VACUUM_MS);
			for (let i = 0; i < sucked.length; i += 1) {
				if (token !== runToken) return;
				if (i > 0) {
					const prevDiag = waveIndex(sucked[i - 1]!);
					const thisDiag = waveIndex(sucked[i]!);
					await waitMs(Math.max(0, thisDiag - prevDiag) * NUMBER_WAVE_MS);
				}
				if (token !== runToken) return;
				const sourceItem = sucked[i]!;
				const landedKey = cellKey(sourceItem);
				const prev = prevByKey.get(landedKey);
				const landed = new Set(sucked.slice(0, i + 1).map((item) => cellKey(item)));
				const leftoverAfter = leftoverCoinSum(
					activeReveals.filter(
						(reveal) => reveal.kind === 'coin' && !reveal.collected && !landed.has(cellKey(reveal)),
					),
				);
				running = capPotToBoard(
					roundCoinFace(
						running +
							roundCoinFace(
								Number(
									prev?.potShown ??
										prev?.displayValue ??
										prev?.value ??
										sourceItem.displayValue ??
										sourceItem.value,
								) || 0,
							),
					),
					leftoverAfter,
				);
				const lastHit = i === sucked.length - 1;
				const hitAt = performance.now();
				activeReveals = activeReveals.map((reveal) => {
					if (reveal.reel !== pot.reel || reveal.row !== pot.row || reveal.kind !== 'collector') {
						return reveal;
					}
					return withPotFace(
						{
							...reveal,
							pulseAt: hitAt,
							faceAt: hitAt,
						},
						running,
					);
				});
				ensureRaf();
			}
			if (token !== runToken) return;
			if (running >= POT_SMACK_MIN) await waitMs(POT_SMACK_MS);
			if (token !== runToken) return;
		}

		bolts = [];
		boltMotions = {};
		activeReveals = activeReveals.map((reveal) =>
			reveal.kind === 'coin' || reveal.kind === 'collector'
				? { ...reveal, hideLabel: false, drainStart: undefined, drainDelay: 0 }
				: reveal,
		);
		await waitMs(HOLD_AFTER_VACUUM_MS);
		if (token !== runToken) return;
		ensureRaf();
	};

	const playMultiDistribute = async (roundItems: CoinFeatureItem[], token: number) => {
		if (token !== runToken) return;

		const now = performance.now();
		const prevByCell = new Map(activeReveals.map((r) => [cellKey(r), r]));
		coverWithPots(roundItems.map((item) => ({ reel: item.reel, row: item.row })));

		activeReveals = roundItems.map((item) => {
			const prev = prevByCell.get(cellKey(item));
			const lockedPot = keepExistingPot(item, prev);
			if (lockedPot) return lockedPot;
			const prevUsable = !!prev && !isDrained(prev);
			const valueChanged =
				prevUsable &&
				(item.kind === 'coin' || item.kind === 'collector') &&
				(prev.displayValue !== item.displayValue || prev.value !== item.value);

			if (valueChanged && prevUsable) {
				return {
					...prev,
					key: prev.key,
					spawnAt: prev.spawnAt,
					pulseAt: prev.pulseAt,
					showMultiLabel: prev.showMultiLabel,
					multiLabelAt: prev.multiLabelAt,
					eyeTone: prev.eyeTone,
					eyeFadeAt: prev.eyeFadeAt,
					showFace: prev.showFace ?? true,
					pending: item,
				};
			}

			const visuals = cloverVisuals(item, prevUsable ? prev : undefined);
			return {
				...item,
				key: prevUsable ? prev.key : `${cellKey(item)}:r${item.round ?? 1}`,
				spawnAt: prevUsable ? prev.spawnAt : now,
				pulseAt: prevUsable ? (prev.pulseAt ?? now) : now,
				...visuals,
				showFace: prevUsable ? (prev.showFace ?? true) : true,
			};
		});
		activeReveals = retainMissingPots(
			activeReveals,
			[...prevByCell.values()],
			new Set(roundItems.filter((item) => item.collected).map((item) => cellKey(item))),
		);

		const heads = activeReveals.filter((r) => r.kind === 'multiplier');
		const actingHead =
			heads.find((head) => {
				const prev = prevByCell.get(cellKey(head));
				return head.powerResolved && !prev?.powerResolved;
			}) ?? null;

		if (actingHead) {
			await revealOneMulti(actingHead, token);
			if (token !== runToken) return;
		}

		const revealedHead =
			actingHead == null
				? null
				: (activeReveals.find(
						(reveal) =>
							reveal.kind === 'multiplier' &&
							reveal.reel === actingHead.reel &&
							reveal.row === actingHead.row,
					) ?? actingHead);
		const targets = activeReveals
			.filter((r) => (r.kind === 'coin' || r.kind === 'collector') && r.pending)
			.sort(columnOrder);
		const pairs =
			revealedHead == null
				? []
				: targets
						.filter((target) => isAdjacent8(revealedHead, target))
						.map((target) => ({ target, head: revealedHead }));

		const flyAt = performance.now();
		bolts = pairs.map((pair, index) => ({
			key: `bolt:${cellKey(pair.target)}`,
			fromReel: pair.head.reel,
			fromRow: pair.head.row,
			toReel: pair.target.reel,
			toRow: pair.target.row,
			startAt: flyAt + index * pacedMs(BOLT_STAGGER_MS),
			duration: pacedMs(BOLT_MS),
			label: coinOverlayLabel(pair.head),
			tone: 'multi' as const,
			eyeTone: pair.head.eyeTone ?? multiEyeTone(pair.head.value),
		}));
		ensureRaf();

		if (pairs.length === 0) {
			await waitMs(HOLD_AFTER_MULTI_MS);
			return;
		}

		await waitMs(BOLT_MS);
		for (let i = 0; i < pairs.length; i += 1) {
			if (token !== runToken) return;
			if (i > 0) await waitMs(BOLT_STAGGER_MS);
			if (token !== runToken) return;
			const hit = pairs[i]!.target;
			const hitAt = performance.now();
			const swappedKeys: string[] = [];
			activeReveals = activeReveals.map((reveal) => {
				if (reveal.reel !== hit.reel || reveal.row !== hit.row || !reveal.pending) {
					return reveal;
				}
				const next = reveal.pending;
				const rawNext = Number(next.displayValue ?? next.value ?? 0);
				const nextFace =
					next.kind === 'collector'
						? capPotFace(rawNext)
						: capWinMultiplier(rawNext);
				const shown =
					next.kind === 'collector'
						? nextFace > 0
							? nextFace
							: potFaceOf(reveal)
						: nextFace;
				const metal =
					next.kind === 'coin'
						? coinMetalForFace(
								nextFace,
								Number(next.tileLevel ?? reveal.tileLevel ?? 1),
							)
						: null;
				if (metal && metal.symbol !== displaySymbol(reveal)) swappedKeys.push(reveal.key);
				return {
					...reveal,
					...next,
					key: reveal.key,
					symbol: metal?.symbol ?? next.symbol ?? reveal.symbol,
					tileLevel: metal?.tileLevel ?? next.tileLevel ?? reveal.tileLevel,
					value: shown,
					displayValue: shown,
					resolvedValue: shown,
					payout: shown,
					spawnAt: reveal.spawnAt,
					faceAt: hitAt,
					pulseAt: hitAt,
					xnPop: true,
					showMultiLabel: reveal.showMultiLabel,
					multiLabelAt: reveal.multiLabelAt,
					eyeTone: reveal.eyeTone,
					eyeFadeAt: reveal.eyeFadeAt,
					showFace: true,
					hideLabel: false,
					pending: undefined,
					potShown: next.kind === 'collector' ? shown : reveal.potShown,
				};
			});
			if (swappedKeys.length > 0) {
				metalHeld = { ...metalHeld, ...Object.fromEntries(swappedKeys.map((key) => [key, true as const])) };
			}
			ensureRaf();
		}

		await waitMs(Math.max(HOLD_AFTER_MULTI_MS, XN_POP_MS));
		if (token !== runToken) return;
		bolts = [];
		boltMotions = {};
	};

	const playDefaultCollect = async (token: number) => {
		if (token !== runToken) return 0;

		const leftovers = activeReveals
			.filter(
				(reveal) =>
					!reveal.collected &&
					(reveal.kind === 'coin' || reveal.kind === 'collector'),
			)
			.sort(waveOrder);
		const flyerFace = (item: (typeof leftovers)[number]) =>
			item.kind === 'collector' ? potFaceOf(item) : prizeValue(item);
		const valued = leftovers.filter((item) => flyerFace(item) > 0);
		let running = 0;
		const flyers: typeof valued = [];
		const skipKeys = new Set<string>();
		for (const item of valued) {
			if (running >= MAX_WIN_MULTIPLIER) {
				skipKeys.add(cellKey(item));
				continue;
			}
			flyers.push(item);
			running = Math.min(MAX_WIN_MULTIPLIER, running + flyerFace(item));
		}
		const paid = capWinMultiplier(
			featurePaidTotal > 0
				? featurePaidTotal
				: Math.round(running * 100) / 100,
		);
		if (paid <= 0 && leftovers.length === 0) {
			return 0;
		}

		const leftoverKeys = new Set(leftovers.map((item) => cellKey(item)));
		const hideLeftoverNumbers = () => {
			activeReveals = activeReveals.map((reveal) =>
				leftoverKeys.has(cellKey(reveal)) ? { ...reveal, hideLabel: true } : reveal,
			);
			bolts = [];
			boltMotions = {};
			ensureRaf();
		};

		collectTotal = 0;
		showCollectTotal = false;

		if (flyers.length > 0) {
			const now = performance.now();
			const sink = boardCenterPos();
			activeReveals = activeReveals.map((reveal) =>
				leftoverKeys.has(cellKey(reveal)) ? { ...reveal, hideLabel: true } : reveal,
			);
			const leaveStep = Math.min(GATHER_ORDER_STEP_MS, GATHER_ORDER_SPAN_MS / Math.max(1, flyers.length - 1));
			const leaveOf = new Map(flyers.map((item, index) => [cellKey(item), index * leaveStep]));
			bolts = flyers.map((item) => {
				const amount = flyerFace(item);
				const from = homePos(item.reel, item.row);
				const ctrl = gatherControl(from, sink, item.reel, item.row);
				const leave = leaveOf.get(cellKey(item)) ?? 0;
				const duration =
					GATHER_MS + (gatherUnitHash(item.reel, item.row, 4) * 2 - 1) * GATHER_DURATION_JITTER_MS;
				return {
					key: `pay:${cellKey(item)}`,
					fromReel: item.reel,
					fromRow: item.row,
					toReel: 2,
					toRow: 2,
					toX: sink.x,
					toY: sink.y,
					ctrlX: ctrl.x,
					ctrlY: ctrl.y,
					startAt: now + leave,
					duration,
					label: formatCoinFaceLabel(amount),
					tone: 'face' as const,
					symbol: displaySymbol(item),
					arcToCenter: true,
				};
			});
			ensureRaf();
			const lastLeave = (flyers.length - 1) * leaveStep;
			await waitRawMs(GATHER_MS + lastLeave + GATHER_DURATION_JITTER_MS);
			if (token !== runToken) return 0;
		}

		bolts = [];
		boltMotions = {};
		showCollectTotal = false;
		collectTotal = 0;

		if (paid <= 0) {
			hideLeftoverNumbers();
			return 0;
		}

		const hitCap = paid >= MAX_WIN_MULTIPLIER || running >= MAX_WIN_MULTIPLIER;
		if (hitCap) {
			hideLeftoverNumbers();
			hideNonMaxWinPayLabels();
			await waitMs(HOLD_AFTER_MAX_WIN_POT_MS);
			if (token !== runToken) return MAX_WIN_MULTIPLIER;
			const shown = await presentSpinWinOnce(token, maxWinBookAmount());
			if (!shown) return MAX_WIN_MULTIPLIER;
			await waitRawMs(HOLD_AFTER_BIG_WIN_BOARD_MS);
			if (token !== runToken) return MAX_WIN_MULTIPLIER;
			settleCollectedCoins({ maxWin: true });
			return MAX_WIN_MULTIPLIER;
		}

		const bookAmount = capBookAmount(paid * BOOK_AMOUNT_MULTIPLIER);
		const amountOnly = paid < CENTER_WIN_COUNT_UP_MIN_MULTIPLIER;
		if (amountOnly) {
			hideLeftoverNumbers();
		} else {
			activeReveals = activeReveals.map((reveal) =>
				leftoverKeys.has(cellKey(reveal)) && !skipKeys.has(cellKey(reveal))
					? { ...reveal, hideLabel: false }
					: leftoverKeys.has(cellKey(reveal))
						? { ...reveal, hideLabel: true }
						: reveal,
			);
			bolts = [];
			boltMotions = {};
			ensureRaf();
		}
		const shown = await presentSpinWinOnce(token, bookAmount, { amountOnly });
		if (!shown) return paid;
		if (!amountOnly) {
			await waitRawMs(HOLD_AFTER_BIG_WIN_BOARD_MS);
		}
		return paid;
	};

	const playRegenRound = async (roundItems: CoinFeatureItem[], token: number) => {
		if (token !== runToken) return;

		const prevByCell = new Map(activeReveals.map((r) => [cellKey(r), r]));
		const sittingPotKeys = new Set(
			activeReveals
				.filter((reveal) => reveal.kind === 'collector' && !reveal.collected)
				.map((reveal) => cellKey(reveal)),
		);
		const sittingPot = (item: CoinFeatureItem) => sittingPotKeys.has(cellKey(item));
		const newcomers = roundItems.filter(
			(item) => item.reactivate && !sittingPot(item),
		);
		const stayingPots = activeReveals
			.filter((reveal) => reveal.kind === 'collector' && !reveal.collected)
			.map((prev) => {
				const next = roundItems.find(
					(item) => item.kind === 'collector' && !item.collected && cellKey(item) === cellKey(prev),
				);
				return next ?? prev;
			});
		const staying = [
			...stayingPots,
			...roundItems.filter(
				(item) => !sittingPot(item) && !item.reactivate && !item.collected,
			),
		];
		const now = performance.now();
		activeReveals = staying.map((item) => {
			const prev = prevByCell.get(cellKey(item));
			const prevUsable = !!prev && !isDrained(prev);
			const visuals = cloverVisuals(item, prevUsable ? prev : undefined);
			const sucked = potCell(item) && item.collected;
			const face = sucked
				? 0
				: item.kind === 'collector'
					? Math.max(prevUsable ? potFaceOf(prev) : 0, potFaceOf(item))
					: 0;
			const mapped = {
				...item,
				key: prevUsable ? prev.key : `${cellKey(item)}:r${item.round ?? 1}`,
				spawnAt: prevUsable ? prev.spawnAt : now,
				pulseAt: prevUsable ? (prev.pulseAt ?? now) : now,
				...visuals,
				showFace: prevUsable ? (prev.showFace ?? true) : item.kind !== 'coin',
				hideLabel: sucked || (prevUsable ? prev.hideLabel : undefined),
				potShown: item.kind === 'collector' ? face : prevUsable ? prev.potShown : undefined,
			};
			return item.kind === 'collector' && !sucked ? withPotFace(mapped, face) : mapped;
		});
		const stayKeys = new Set(activeReveals.map((r) => r.key));
		motions = Object.fromEntries(
			Object.entries(motions).filter(([key]) => stayKeys.has(key)),
		);
		if (newcomers.length > 0) {
			await spawnRound(newcomers, token, { append: true });
		} else {
			ensureRaf();
			await waitMs(HOLD_AFTER_UPDATE_MS);
		}
	};

	const updateRound = async (roundItems: CoinFeatureItem[], token: number) => {
		if (token !== runToken) return;

		const prevByCell = new Map(activeReveals.map((r) => [cellKey(r), r]));
		const sittingPotKeys = new Set(
			activeReveals
				.filter((reveal) => reveal.kind === 'collector' && !reveal.collected)
				.map((reveal) => cellKey(reveal)),
		);
		const sittingPot = (item: CoinFeatureItem) => sittingPotKeys.has(cellKey(item));

		const taggedAction = roundItems.find((item) => item.action)?.action;
		const cloverJustApplied = roundItems.some((item) => {
			if (item.kind !== 'multiplier' || !item.powerResolved) return false;
			const prev = prevByCell.get(cellKey(item));
			return !prev?.powerResolved;
		});
		const isCollect = roundItems.some((item) => {
			if (!item.collected) return false;
			if (item.kind !== 'coin' && item.kind !== 'collector') return false;
			const prev = prevByCell.get(cellKey(item));
			return !prev?.collected;
		});
		const newcomers = roundItems.filter(
			(item) => item.reactivate && !sittingPot(item),
		);
		const isReactivate = newcomers.length > 0;

		if (taggedAction === 'collect' || (!taggedAction && isCollect)) {
			await playVacuumRound(roundItems, token);
			return;
		}

		if (taggedAction === 'regen' || taggedAction === 'spawn' || (!taggedAction && isReactivate)) {
			await playRegenRound(roundItems, token);
			return;
		}

		if (taggedAction === 'multi' || (!taggedAction && cloverJustApplied)) {
			await playMultiDistribute(roundItems, token);
			return;
		}

		const now = performance.now();
		coverWithPots(roundItems.map((item) => ({ reel: item.reel, row: item.row })));

		const newSchedule = scheduleAppearThenFlip(
			roundItems.filter((item) => {
				const prev = prevByCell.get(cellKey(item));
				return !prev || isDrained(prev);
			}),
			now,
		);
		activeReveals = roundItems.map((item) => {
			const prev = prevByCell.get(cellKey(item));
			const lockedPot = keepExistingPot(item, prev);
			if (lockedPot) return lockedPot;
			const prevUsable = !!prev && !isDrained(prev);
			const isNew = !prevUsable;
			const valueChanged =
				prevUsable &&
				(prev.displayValue !== item.displayValue ||
					prev.value !== item.value ||
					prev.symbol !== item.symbol ||
					prev.kind !== item.kind);
			// VA8: new re-reveal pieces also appear in a wave, then only the coins flip.
			const newTiming = isNew ? newSchedule.at(item) : undefined;
			const waveAt = newTiming ? newTiming.spawnAt : now;
			const visuals = cloverVisuals(item, prevUsable ? prev : undefined);

			const mapped = {
				...item,
				key: prevUsable ? prev.key : `${cellKey(item)}:r${item.round ?? 1}`,
				loadAt: newTiming ? newTiming.loadAt : prev?.loadAt,
				spawnAt: isNew ? waveAt : prev.spawnAt,
				pulseAt: valueChanged || isNew ? (isNew ? waveAt : now) : prev.pulseAt,
				...visuals,
				showFace: prevUsable ? (prev.showFace ?? true) : item.kind !== 'coin',
			};
			if (item.kind === 'collector') {
				return withPotFace(mapped, Math.max(prevUsable ? potFaceOf(prev) : 0, potFaceOf(item)));
			}
			if (item.kind === 'coin') {
				const n = capWinMultiplier(Number(item.displayValue ?? item.value ?? 0));
				return { ...mapped, value: n, displayValue: n, resolvedValue: n, payout: n };
			}
			return mapped;
		});
		activeReveals = retainMissingPots(
			activeReveals,
			[...prevByCell.values()],
			new Set(roundItems.filter((item) => item.collected).map((item) => cellKey(item))),
		);

		ensureRaf();
		await waitMs(HOLD_AFTER_UPDATE_MS + newSchedule.span);
	};

	const showReveals = async (items: CoinFeatureItem[], paidTotal = 0): Promise<void> => {
		runToken += 1;
		const token = runToken;
		winPresentedThisReveal = false;
		clearRevealTimers();
		bolts = [];
		boltMotions = {};
		featurePaidTotal = capWinMultiplier(paidTotal);

		const prior = revealComplete;
		revealComplete = null;
		prior?.();

		const gridItems = coinFeatureGridItems(items);
		if (gridItems.length === 0) {
			finishReveal();
			return;
		}

		beginCoinFeatureDim(gridItems);
		if (token !== runToken) return;

		return new Promise((resolve) => {
			revealComplete = resolve;
			stateSpinSkip.coinFeatureRunning = true;

			const rounds = [...new Set(gridItems.map((item) => item.round ?? 1))].sort(
				(a, b) => a - b,
			);

			void (async () => {
				try {
					for (let i = 0; i < rounds.length; i += 1) {
						if (token !== runToken) return;
						const round = rounds[i]!;
						const roundItems = gridItems.filter((item) => (item.round ?? 1) === round);
						const isLast = i === rounds.length - 1;

						if (i === 0) await spawnRound(roundItems, token);
						else await updateRound(roundItems, token);

						if (token !== runToken) return;
						if (isFxLabActive() && stateFxLab.forceShowPowerLabels) {
							releaseRevealWait();
							return;
						}
						if (winPresentedThisReveal) {
							settleCollectedCoins();
							return;
						}
						if (boardAtMaxWin() || leftoverAtCap()) {
							await collectTowardMaxWin(token);
							return;
						}
						if (!isLast) {
							await waitMs(ROUND_GAP_MS);
							continue;
						}

						const hasPowers = gridItems.some(
							(item) => item.kind === 'multiplier' || item.kind === 'collector',
						);
						// Sit-freeze only for Coin-powers lab mocks — not live books under ?debug=true.
						if (stateFxLab.forceShowPowerLabels && !hasPowers) {
							releaseRevealWait();
							return;
						}

						const collectedPaid = await playDefaultCollect(token);
						if (token !== runToken) return;
						settleCollectedCoins();
					}
				} catch (error) {
					if (import.meta.env.DEV) {
						console.warn('[coinFeature] reveal failed', error);
					}
					if (token === runToken) finishReveal();
				}
			})();
		});
	};

	const drawPowerPlaque =
		(kind: CoinFeatureItem['kind']) => (g: import('pixi.js').Graphics) => {
			const { fill, stroke } = powerColors(kind);
			const size = SYMBOL_SIZE * 0.88;
			const half = size / 2;
			g.clear();
			g.roundRect(-half + 2, -half + 3, size, size, 8);
			g.fill({ color: 0x000000, alpha: 0.35 });
			g.roundRect(-half, -half, size, size, 8);
			g.fill({ color: fill, alpha: 1 });
			g.stroke({ color: stroke, width: 4, alpha: 1 });
			g.roundRect(-half + 6, -half + 6, size - 12, size - 12, 4);
			g.stroke({ color: 0xffffff, width: 2, alpha: 0.35 });
		};

	const drawCollectChip = (g: import('pixi.js').Graphics) => {
		g.clear();
		g.circle(0, 0, 16);
		g.fill({ color: 0xc47a12, alpha: 0.95 });
		g.stroke({ color: 0xffe082, width: 3, alpha: 1 });
	};

	onMount(() => {
		markFxLabPresenterReady();
		return () => {
			runToken += 1;
			finishReveal();
		};
	});

	context.eventEmitter.subscribeOnMount({
		monkeyBoardActivation: async (event) => {
			const items = ensurePrizesOnLitTiles(
				normalizeCoinFeatureItems(
					event.payload.coinFeature,
					event.payload.tileMultipliers,
				),
				event.payload.tileLevels ?? getLastTileLevels(),
			);
			const bookTotal =
				event.payload.coinFeature?.totalPayout ??
				(event.payload.activationWin > 0 ? event.payload.activationWin / 100 : undefined);
			await showReveals(items, coinFeaturePaidTotal(items, bookTotal));
		},

		monkeyMechanicsReset: (event) => {
			if (!event.instant && isHeldBoardDismissActive()) return;
			// Bonus after-screen: keep the last coin sit. Next base spin still leaves them.
			if (!event.instant && stateGame.gameType === 'freegame') return;
			runToken += 1;
			finishReveal();
		},

		heldBoardSpinAway: () => {
			runToken += 1;
			beginHeldBoardFollowReel();
		},

		bonusSkip: () => {
			// VA7: the coin game drops out at once so the bonus can jump to TOTAL WIN.
			runToken += 1;
			finishReveal();
		},

		coinFeatureClear: () => {
			if (isFxLabActive() && stateFxLab.forceShowPowerLabels) return;
			runToken += 1;
			finishReveal();
		},

		winSkip: () => {
			if (!revealComplete) return;
			flushWaits();
		},

		spinSkipPressToContinue: () => {
			if (!revealComplete) return;
			// VA7: hurry only the step on screen. The newest wait is the current step.
			const current = [...pendingWaits].pop();
			current?.();
		},
	});
</script>

{#snippet coinDisc(name: 'CB' | 'CS' | 'CG', onFlipEnd: () => void)}
	{@const info = getSymbolInfo({ rawSymbol: { name }, state: 'static' })}
	<!-- Nov 28 art pack: the coin Spine is held still; the flip is the scaleX tween around it. -->
	{#if info.type === 'spine'}
		<SymbolSpine symbolInfo={info} loop={false} listener={{ complete: onFlipEnd }} />
	{:else}
		<SymbolSprite symbolInfo={info} />
	{/if}
{/snippet}

{#snippet heldCoinDisc(name: 'CB' | 'CS' | 'CG')}
	{@const info = getSymbolInfo({ rawSymbol: { name }, state: 'static' })}
	{#if info.type === 'spine'}
		<SymbolSpine symbolInfo={info} loop={false} listener={{}} />
	{:else}
		<SymbolSprite symbolInfo={info} />
	{/if}
{/snippet}

{#snippet coinFaceNumber(label: string, symbol: string, fontSize: number, scale: number, alpha: number)}
	<CoinFaceNumber
		{label}
		{symbol}
		{fontSize}
		{scale}
		{alpha}
		fontFamily={coinFaceFont}
		preset={coinFacePreset}
	/>
{/snippet}

<BoardContainer zIndex={leaving ? zIndexes.boardSymbols : zIndexes.paylineWin}>
	<BoardMask />
	{#each activeReveals as reveal (reveal.key)}
		{@const blank = reveal.showFace === false}
		{@const motion = motions[reveal.key] ?? hiddenMotion(reveal.reel, reveal.row)}
		{@const spriteKey = powerSpriteKey(reveal)}
		{@const power = isPower(reveal)}
		<Container
			x={motion.x}
			y={motion.y}
			zIndex={20}
			scale={{ x: (motion.scaleX ?? 1) * motion.scale, y: motion.scale }}
			alpha={motion.alpha}
		>
			{#if motion.back}
				<!-- VA7: blank coin back (load-in, first half of the flip). -->
				<Container x={coinArtNudge.x} y={coinArtNudge.y} scale={coinArtNudge.scale}>
					<!-- VA11: a still disc. The spine's own flip played for a few frames on mount, which read as a second flip. -->
					{@render heldCoinDisc(coinBackSymbol(reveal))}
				</Container>
			{:else if !motion.showFaceArt}
				<!-- Ranked tile is still the back of the flip. -->
			{:else if blank}
				{@render heldCoinDisc(displaySymbol(reveal))}
			{:else if reveal.kind === 'multiplier'}
				<Sprite
					key="XM_hollow"
					anchor={0.5}
					width={MULTI_SPRITE_SIZE}
					height={MULTI_SPRITE_SIZE}
				/>
				{#if reveal.eyeTone}
					<Container alpha={motion.eyeAlpha ?? 0}>
						<Sprite
							key={multiEyeSpriteKey(reveal.eyeTone)}
							anchor={0.5}
							width={MULTI_SPRITE_SIZE}
							height={MULTI_SPRITE_SIZE}
						/>
					</Container>
				{/if}
			{:else if power && spriteKey}
				{@const powerSize = reveal.kind === 'collector' ? COLLECTOR_SPRITE_SIZE : MULTI_SPRITE_SIZE}
				<Sprite
					key={spriteKey}
					anchor={0.5}
					width={powerSize}
					height={powerSize}
				/>
			{:else if power}
				<Graphics draw={drawPowerPlaque(reveal.kind)} />
			{:else}
				<Container x={coinArtNudge.x} y={coinArtNudge.y} scale={coinArtNudge.scale}>
					{@render heldCoinDisc(displaySymbol(reveal))}
				</Container>
			{/if}
		</Container>
	{/each}
</BoardContainer>

<BoardContainer zIndex={leaving ? zIndexes.boardSymbols : zIndexes.coinFeature}>
	<BoardMask enabled={leaving} />
	{#each activeReveals as reveal (reveal.key)}
		{@const blank = reveal.showFace === false}
		{@const motion = motions[reveal.key] ?? hiddenMotion(reveal.reel, reveal.row)}
		{@const rawLabel =
			blank ||
			reveal.hideLabel ||
			motion.showLabel !== true ||
			motion.labelScale <= 0
				? ''
				: reveal.kind === 'collector'
					? (potFaceOf(reveal) > 0 ? formatCoinFaceLabel(potFaceOf(reveal)) : '')
					: coinOverlayLabel(reveal)}
		{@const label =
			reveal.kind === 'collector' && rawLabel === 'POT'
				? ''
				: reveal.kind === 'multiplier' && !reveal.showMultiLabel
					? ''
					: rawLabel}
		{#if label}
			{@const sit = reveal.kind === 'multiplier' ? multiLabelNudge() : coinLabelNudge(label)}
			<Container
				x={motion.x}
				y={motion.y}
				zIndex={motion.labelScale > 1.08 ? 36 : 20}
				scale={{ x: (motion.scaleX ?? 1) * motion.scale, y: motion.scale }}
				alpha={motion.alpha}
			>
				<Container x={sit.x} y={sit.y}>
					{@render coinFaceNumber(
						label,
						faceNumberSymbol(reveal),
						reveal.kind === 'collector' ? potLabelFontSize(label) : labelFontSize(label),
						motion.labelScale,
						motion.labelAlpha ?? Math.min(1, motion.labelScale),
					)}
				</Container>
			</Container>
		{/if}
	{/each}

	{#each bolts as bolt (bolt.key)}
		{@const motion = boltMotions[bolt.key] ?? hiddenMotion(bolt.fromReel, bolt.fromRow)}
		{@const collect = bolt.tone === 'collect'}
		{@const face = bolt.tone === 'face'}
		<Container
			x={motion.x}
			y={motion.y}
			zIndex={30}
			scale={motion.scale}
			alpha={motion.alpha}
		>
			{#if collect}
				<Graphics draw={drawCollectChip} />
			{/if}
			{#if face}
				{@const sit = coinLabelNudge(bolt.label)}
				<Container x={sit.x} y={sit.y}>
					<CoinFaceNumber
						label={bolt.label}
						symbol={bolt.symbol ?? 'CB'}
						fontSize={labelFontSize(bolt.label)}
						fontFamily={coinFaceFont}
						preset={coinFacePreset}
					/>
				</Container>
			{:else if collect}
				<Text
					anchor={0.5}
					text={bolt.label}
					style={{
						fontFamily: fontReady ? COIN_FACE_FONT : 'Arial',
						fontSize: 22,
						fontWeight: PRIZE_NUMBER_WEIGHT,
						fill: 0xffffff,
						align: 'center',
						stroke: { color: 0x3a2208, width: 4, join: 'round', cap: 'round' },
					}}
				/>
			{:else}
				{@const sit = multiLabelNudge()}
				<Container x={sit.x} y={sit.y}>
					<CoinFaceNumber
						label={bolt.label}
						symbol={bolt.eyeTone === 'yellow'
							? 'XM_yellow'
							: bolt.eyeTone === 'red'
								? 'XM_red'
								: 'XM_green'}
						fontSize={28}
						fontFamily={coinFaceFont}
						preset={coinFacePreset}
					/>
				</Container>
			{/if}
		</Container>
	{/each}

	{#if showCollectTotal && collectTotal > 0}
		{@const totalLabel = formatCoinFaceLabel(collectTotal)}
		{@const sit = coinLabelNudge(totalLabel)}
		<Container x={SYMBOL_SIZE * 3 + sit.x} y={SYMBOL_SIZE * 2.5 + sit.y} zIndex={40}>
			<CoinFaceNumber
				label={totalLabel}
				symbol={coinMetalForFace(collectTotal).symbol}
				fontSize={collectTotal >= 100 ? 36 : 48}
				fontFamily={coinFaceFont}
				preset={coinFacePreset}
			/>
		</Container>
	{/if}
</BoardContainer>
