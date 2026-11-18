import type { EmitterEventBoard } from '../components/Board.svelte';
import type { EmitterEventBoardFrame } from '../components/BoardFrame.svelte';
import type { EmitterEventClusterWinAmounts } from '../components/ClusterWinAmounts.svelte';
import type { EmitterEventTumbleBoard } from '../components/TumbleBoard.svelte';
import type { EmitterEventTumbleWinAmount } from '../components/TumbleWinAmount.svelte';
import type { EmitterEventFreeSpinIntro } from '../components/MonkeyFreeSpinIntro.svelte';
import type { EmitterEventFreeSpinCounter } from '../components/FreeSpinCounter.svelte';
import type { EmitterEventFreeSpinOutro } from '../components/FreeSpinOutro.svelte';
import type { EmitterEventWin } from '../components/Win.svelte';
import type { EmitterEventSound } from '../components/Sound.svelte';
import type { EmitterEventMultiplierGrid } from '../components/MultiplierGrid.svelte';
import type { EmitterEventTransition } from '../components/Transition.svelte';
import type { EmitterEventKongClub } from '../components/KongClubMechanics.svelte';
import type { EmitterEventTileLevelGrid } from '../components/TileLevelGrid.svelte';
import type { EmitterEventPaylineWin } from '../components/PaylineWinHighlight.svelte';
import type { EmitterEventBlackScreen } from '../components/BlackScreenFade.svelte';
import type { EmitterEventMysteryRoll } from '../components/MysteryRoll.svelte';

export type EmitterEventSpinSkip =
	| { type: 'winSkip' }
	| { type: 'spinSkipPressToContinue' };

/**
 * VA1 (Nov 17, "the UI should already be there"): put the bar on screen at once, with no
 * fade, while the curtain is still shut, so it is already there when the curtain opens.
 */
export type EmitterEventUiUnderCover = { type: 'uiShowUnderCover' };
/** VA7: hold-to-skip-bonus. The coin game drops out at once (bonusSkip.svelte.ts). */
export type EmitterEventBonusSkip = { type: 'bonusSkip' };

export type EmitterEventGame =
	| EmitterEventBoard
	| EmitterEventBoardFrame
	| EmitterEventClusterWinAmounts
	| EmitterEventTumbleBoard
	| EmitterEventTumbleWinAmount
	| EmitterEventWin
	| EmitterEventFreeSpinIntro
	| EmitterEventFreeSpinCounter
	| EmitterEventFreeSpinOutro
	| EmitterEventSound
	| EmitterEventMultiplierGrid
	| EmitterEventTransition
	| EmitterEventKongClub
	| EmitterEventTileLevelGrid
	| EmitterEventPaylineWin
	| EmitterEventBlackScreen
	| EmitterEventSpinSkip
	| EmitterEventUiUnderCover
	| EmitterEventBonusSkip
	| EmitterEventMysteryRoll;
