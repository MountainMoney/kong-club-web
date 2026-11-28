import { stateBet } from 'state-shared';

import { stateGame } from './stateGame.svelte';
import { eventEmitter } from './eventEmitter';
import { clearDeferredCoinSeeds } from './coinSeedDeferral';
import { isHeldFeatureBoardMode, isPeakSpinBetMode } from './betModes';
import { beginHeldBoardDismiss, hasSittingCoinCells } from './coinFeatureCover.svelte';

/** Clear level-up tiles + progress as soon as the player commits the next base spin. */
export const resetBaseSpinVisualsOnClick = () => {
	if (stateGame.gameType !== 'basegame') return;
	clearDeferredCoinSeeds();
	const peak = isPeakSpinBetMode(stateBet.activeBetModeKey);
	if (peak) {
		eventEmitter.broadcast({ type: 'peakBarSpinReset' });
	}
	// VA9: coins spin away with the reels at every speed (turbo used to skip this).
	const sitLeave = hasSittingCoinCells();
	if (sitLeave) {
		beginHeldBoardDismiss();
		eventEmitter.broadcast({ type: 'heldBoardSpinAway' });
		if (isHeldFeatureBoardMode(stateBet.activeBetModeKey) || peak) return;
	}
	if (!peak) {
		eventEmitter.broadcast({ type: 'monkeyMechanicsReset' });
	}
};
