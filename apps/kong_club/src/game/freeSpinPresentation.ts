import { stateSlots } from 'utils-slots/src/stateSlots.svelte';

import type { Position } from './types';
import { stateGame, stateGameDerived } from './stateGame.svelte';
import { eventEmitter } from './eventEmitter';
import { beginFsIntroBlock, endFsIntroBlock } from './gameplayLock.svelte';
import {
	beginReelsRolling,
	endReelsRolling,
	skippableDelay,
	withForceSkipSpin,
} from './spinSkip.svelte';
import { waitForTimeout } from 'utils-shared/wait';
import {
	placeScattersOnBoard,
	resolveRevealAnticipation,
	stripScattersFromBoard,
} from './scatterAnticipation';
import { scaleFeatureMs } from './winPresentationTempo';
import { forceNormalSpeedForBonus } from './spinSpeed.svelte';
import { BONUS_TRIGGER_HOLD_MS } from './clusterConnectionTempo';
import { endFullBoardShrink } from './coinFeatureCover.svelte';
import { clearLastTileLevels } from './lastTileLevels';
import { playBlackScreenTransition } from './blackScreenTransition';
import { prepareBonusEntryUnderBlack } from './bonusIntroPresentation.svelte';

export const BONUS_SPINS_TOTAL = 10;
const SCATTER_ROLL_IN_SETTLE_MS = 450;

type AnimateSymbols = (args: { positions: Position[] }) => Promise<void>;

export const buyBonusTriggerPositions = (scatterCount: 3 | 4 | 5): Position[] => {
	const reels =
		scatterCount === 5 ? [0, 1, 2, 3, 4] : scatterCount === 3 ? [0, 2, 4] : [0, 2, 3, 5];
	return reels.map((reel) => ({ reel, row: 3 }));
};

/**
 * VA9 (Nov 19, law): the Mystery Bonus buy "drops two scatters in the first two reels every
 * single time", then the rest decide the bonus: the third can land on reel 3 (then reels 4–5
 * bait and miss) or tease all the way to the last reel. Hear and Speak follow the same idea.
 * Presentation only: the book already holds the bonus.
 */
export const mysteryDropPositions = (scatterCount: 3 | 4 | 5): Position[] => {
	const late = Math.random() < 0.5;
	const reels =
		scatterCount === 3
			? late
				? [0, 1, 5]
				: [0, 1, 2]
			: scatterCount === 4
				? late
					? [0, 1, 2, 5]
					: [0, 1, 2, 3]
				: late
					? [0, 1, 2, 3, 5]
					: [0, 1, 2, 3, 4];
	// Book rows 1–5; vary them so the drop doesn't look planted on one line.
	return reels.map((reel) => ({ reel, row: 1 + Math.floor(Math.random() * 5) }));
};

const clearScatterRollIn = () => {
	stateGame.scatterRollInActive = false;
	stateGame.scatterRollInCount = 3;
	stateGame.board.forEach((reel) => {
		reel.reelState.anticipating = false;
		reel.reelState.anticipationLevel = 0;
	});
	eventEmitter.broadcast({ type: 'soundStop', name: 'sfx_anticipation' });
};

/** Buy-bonus entry — FS chrome without scatter intro card. */
export const presentBuyBonusFreeSpinEntry = async ({
	tier = 1,
}: {
	tier?: number;
} = {}) => {
	forceNormalSpeedForBonus();
	eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_superfreespin' });
	await eventEmitter.broadcastAsync({ type: 'uiHide' });
	await eventEmitter.broadcastAsync({ type: 'transition' });
	eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
	stateGame.gameType = 'freegame';
	stateGame.sessionBonusTier = tier === 3 ? 3 : tier === 1 ? 1 : 2;
	eventEmitter.broadcast({ type: 'boardFrameGlowShow' });
	eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
	eventEmitter.broadcast({
		type: 'freeSpinCounterUpdate',
		current: undefined,
		total: BONUS_SPINS_TOTAL,
	});
	await eventEmitter.broadcastAsync({ type: 'uiShow' });
	await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
	eventEmitter.broadcast({ type: 'drawerFold' });
};

/** Buy path: land 3/4/5 ST, then intro. See clears the board; Hear/Madness keep it. */
export const presentBuyBonusFreeSpinTrigger = async ({
	scatterCount,
	animateSymbols,
	tier = 1,
	keepBoard = scatterCount >= 4,
	positions: givenPositions,
	tease = false,
}: {
	scatterCount: 3 | 4 | 5;
	animateSymbols: AnimateSymbols;
	tier?: number;
	keepBoard?: boolean;
	/** Where the scatters land (default: the fixed buy layout). */
	positions?: Position[];
	/** VA9 Mystery: play the anticipation tease on the reels after the first two scatters. */
	tease?: boolean;
}) => {
	forceNormalSpeedForBonus();
	const positions = givenPositions ?? buyBonusTriggerPositions(scatterCount);
	const sourceBoard = stripScattersFromBoard(
		stateGameDerived.boardRaw().map((reel) => reel.map((symbol) => ({ ...symbol }))),
	);
	const landingBoard = placeScattersOnBoard(sourceBoard, positions);
	const anticipation = resolveRevealAnticipation(landingBoard, undefined, { skip: !tease });

	stateGame.gameType = 'basegame';
	eventEmitter.broadcast({ type: 'boardFrameGlowHide' });
	eventEmitter.broadcast({ type: 'freeSpinCounterHide' });
	eventEmitter.broadcast({ type: 'boardShow' });
	eventEmitter.broadcast({ type: 'soundScatterCounterClear' });

	stateGame.scatterRollInActive = true;
	stateGame.scatterRollInCount = scatterCount;
	beginReelsRolling();
	if (!stateSlots.isPreSpinning) {
		void stateGameDerived.enhancedBoard.preSpin({});
	}
	try {
		const landSpin = () =>
			stateGameDerived.enhancedBoard.spin({
				revealEvent: {
					index: 0,
					type: 'reveal',
					board: landingBoard,
					anticipation,
					gameType: 'basegame',
				},
			});
		// VA9: the Mystery drop plays its tease at normal pace; other buys still slam in.
		await (tease ? landSpin() : withForceSkipSpin(landSpin));
	} finally {
		stateSlots.isPreSpinning = false;
		endReelsRolling();
		clearScatterRollIn();
	}

	await skippableDelay(scaleFeatureMs(SCATTER_ROLL_IN_SETTLE_MS, 200));
	await presentScatterFreeSpinIntro({
		totalFs: BONUS_SPINS_TOTAL,
		positions,
		animateSymbols,
		tier,
		keepBoard,
	});
};

/** Scatter trigger — full intro with press-to-continue. */
export const presentScatterFreeSpinIntro = async ({
	totalFs,
	positions,
	animateSymbols,
	tier = 1,
	keepBoard: _keepBoard = false,
}: {
	totalFs: number;
	positions: Position[];
	animateSymbols: AnimateSymbols;
	tier?: number;
	/** Kept for callers. Entry no longer shrinks the board away before the bonus. */
	keepBoard?: boolean;
}) => {
	forceNormalSpeedForBonus();
	beginFsIntroBlock();
	try {
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_scatter_win_v2' });
		// Leave the scatter-trigger board up. Shrinking it stuck every symbol at
		// scale 0, so the bonus opened on empty wood. The first bonus spin falls
		// this board out as the new one drops in.
		// Pacing guide: the trigger is held on the board (scatters animating) before the intro.
		await Promise.all([
			animateSymbols({ positions }),
			skippableDelay(scaleFeatureMs(BONUS_TRIGGER_HOLD_MS[0], BONUS_TRIGGER_HOLD_MS[1])),
		]);
		void _keepBoard;
		eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_superfreespin' });
		await playBlackScreenTransition(
			() => {
				// Ryan Nov 10 (Q3 / polish group 2): the bonus look (and Speak's tile clear)
				// swaps under black. It used to swap before the fade, in view.
				stateGame.sessionBonusTier = tier === 3 ? 3 : tier === 1 ? 1 : 2;
				if (tier === 3) {
					clearLastTileLevels();
					eventEmitter.broadcast({ type: 'monkeyTilesClear' });
				}
				prepareBonusEntryUnderBlack(tier);
				eventEmitter.broadcast({ type: 'uiHide' });
			},
			{ keepBlackUntilIntro: true },
		);
		eventEmitter.broadcast({ type: 'freeSpinIntroShow', tier });
		eventEmitter.broadcast({ type: 'soundOnce', name: 'jng_intro_fs' });
		eventEmitter.broadcast({ type: 'soundMusic', name: 'bgm_freespin' });
		await waitForTimeout(32);
		await eventEmitter.broadcastAsync({
			type: 'freeSpinIntroUpdate',
			totalFreeSpins: totalFs,
			tier,
		});
		eventEmitter.broadcast({ type: 'freeSpinIntroSkip' });
		// GG `c4e`: the bonus starts once the card is out and the curtain has opened.
		// VA1 (Nov 17): the bonus UI is switched in under the full cover, so it is already
		// on screen when the curtain opens (it used to fade in after the open).
		const enterBonusUi = () => {
			stateGame.gameType = 'freegame';
			eventEmitter.broadcast({ type: 'boardFrameGlowShow' });
			eventEmitter.broadcast({ type: 'freeSpinCounterShow' });
			eventEmitter.broadcast({
				type: 'freeSpinCounterUpdate',
				current: undefined,
				total: totalFs,
			});
			eventEmitter.broadcast({ type: 'uiShowUnderCover' });
		};
		let enteredUnderCover = false;
		await eventEmitter.broadcastAsync({
			type: 'freeSpinIntroHide',
			beforeOpen: () => {
				enteredUnderCover = true;
				enterBonusUi();
			},
		});
		// Card was not on screen (no curtain moved): switch in now.
		if (!enteredUnderCover) enterBonusUi();
		await eventEmitter.broadcastAsync({ type: 'uiShow' });
		await eventEmitter.broadcastAsync({ type: 'drawerButtonShow' });
		eventEmitter.broadcast({ type: 'drawerFold' });
	} finally {
		endFullBoardShrink();
		endFsIntroBlock();
	}
};
