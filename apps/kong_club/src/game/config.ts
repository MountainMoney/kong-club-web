import { buildClusterPaytable, SMALL_CLUSTER_TIERS } from './clusterPaytable';

/** Trifecta (peak_spin) lock, Nov 11 2026: a dead board pays this floor (x bet); Summit is 1 in this many buys. */
export const PEAK_FLOOR_X = 500;
export const PEAK_SUMMIT_ONE_IN = 140;
/** Live Trifecta boards light this many of the 30 tiles. */
export const PEAK_LIT_MIN = 16;
export const PEAK_LIT_MAX = 20;

export default {
	providerName: 'Trifecta',
	gameName: 'Kong Club',
	gameID: 'kong-club',
	rtp: 0.963,
	numReels: 6,
	numRows: [5, 5, 5, 5, 5, 5],
	/**
	 * Bet multipliers copied from math-publish/index.json (96.3% publish, Nov 11 2026).
	 * Ante is one toggle with four tiers, each its own math mode: ante_2 / ante_3 / ante_5 / ante_10
	 * (odds table in stateAnte.svelte.ts). Mystery's math key is bonus_mystery. `/__math/costs` reads the same index.
	 */
	betModes: {
		base: { cost: 1.0, feature: true, buyBonus: false, rtp: 0.963, max_win: 25000.0 },
		ante_2: { cost: 2.0, feature: true, buyBonus: false, rtp: 0.963, max_win: 25000.0 },
		ante_3: { cost: 3.0, feature: true, buyBonus: false, rtp: 0.963, max_win: 25000.0 },
		ante_5: { cost: 5.0, feature: true, buyBonus: false, rtp: 0.963, max_win: 25000.0 },
		ante_10: { cost: 10.0, feature: true, buyBonus: false, rtp: 0.963, max_win: 25000.0 },
		feature_spin: { cost: 60.0, feature: true, buyBonus: false, rtp: 0.963, max_win: 25000.0 },
		peak_spin: { cost: 1000.0, feature: true, buyBonus: false, rtp: 0.963, max_win: 25000.0 },
		bonus_see: { cost: 150.0, feature: true, buyBonus: true, rtp: 0.963, max_win: 25000.0 },
		bonus_hear: { cost: 250.0, feature: true, buyBonus: true, rtp: 0.963, max_win: 25000.0 },
		bonus_mystery: { cost: 500.0, feature: true, buyBonus: true, rtp: 0.963, max_win: 25000.0 },
	},
	symbols: {
		MW: { paytable: null, special_properties: ['wild'] },
		ST: { paytable: null, special_properties: ['scatter'] },
		CB: { paytable: null, special_properties: ['coin'] },
		CS: { paytable: null, special_properties: ['coin'] },
		CG: { paytable: null, special_properties: ['coin'] },
		BA: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.top) },
		GR: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.high) },
		OR: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.high) },
		CO: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.mid) },
		LE: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.mid) },
		A: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.royals) },
		K: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.royals) },
		Q: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.royals) },
		J: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.royals) },
		T: { paytable: buildClusterPaytable(SMALL_CLUSTER_TIERS.royals) },
	},
	paddingReels: {
		basegame: '',
		freegame: '',
	},
	/** Cluster game — no paylines; empty map satisfies FF win presenter types. */
	paylines: {} as Record<string, number[]>,
};
