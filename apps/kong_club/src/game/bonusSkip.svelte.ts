import { stateBet } from 'state-shared';

import { eventEmitter } from './eventEmitter';
import { stateGame } from './stateGame.svelte';
import { stateSpinSkip } from './spinSkip.svelte';
import { rememberBonusSessionWin } from './bonusSessionWin';
import { applyFreeSpinCounterState } from './bonusSnapshotRestore';
import type { BookEventOfType } from './typesBookEvent';

/**
 * VA7 (Nov 17, law): "the skip bonus doesn't work ... make sure the skip bonus actually skips
 * the bonus". Ryan picked "straight to TOTAL WIN": holding the button ends the step on screen
 * and every remaining bonus event up to `freeSpinEnd` is fast-forwarded (state only, no
 * presentation), so the next thing shown is the TOTAL WIN screen with the final amount.
 */
export const stateBonusSkip = $state({ requested: false, skippedToTotal: false });

export const requestBonusSkip = () => {
	if (stateGame.gameType !== 'freegame') return false;
	stateBonusSkip.requested = true;
	// Hurry whatever is mid-flight: reels snap, the coin game drops out, win counts land.
	stateSpinSkip.forceSkip = true;
	eventEmitter.broadcast({ type: 'bonusSkip' });
	eventEmitter.broadcast({ type: 'winSkip' });
	return true;
};

export const clearBonusSkip = () => {
	stateBonusSkip.requested = false;
};

type AnyBookEvent = { type: string };

/** True when this event should be fast-forwarded instead of played. */
export const shouldFastForwardBonusEvent = (bookEvent: AnyBookEvent) =>
	stateBonusSkip.requested &&
	stateGame.gameType === 'freegame' &&
	bookEvent.type !== 'freeSpinEnd' &&
	bookEvent.type !== 'finalWin';

/** Carry the state a skipped event would have set (win total, spin counter). */
export const applyFastForwardedBonusEvent = (bookEvent: AnyBookEvent) => {
	if (bookEvent.type === 'setTotalWin') {
		const amount = (bookEvent as BookEventOfType<'setTotalWin'>).amount;
		stateBet.winBookEventAmount = rememberBonusSessionWin(amount);
	} else if (bookEvent.type === 'updateFreeSpin') {
		const event = bookEvent as BookEventOfType<'updateFreeSpin'>;
		applyFreeSpinCounterState(event.amount, event.total);
	}
};

/** Board cleanup right before TOTAL WIN when the bonus was skipped. */
export const finishBonusSkip = () => {
	if (!stateBonusSkip.requested) return;
	stateBonusSkip.requested = false;
	// VA9 (Nov 19): a skipped bonus shows TOTAL WIN with the final amount, no count-up.
	stateBonusSkip.skippedToTotal = true;
	stateSpinSkip.forceSkip = false;
	eventEmitter.broadcast({ type: 'coinFeatureClear' });
	eventEmitter.broadcast({ type: 'paylineWinHide' });
	eventEmitter.broadcast({ type: 'monkeyMechanicsReset', instant: true });
};
