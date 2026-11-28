import { logoFile } from './cardArt.svelte';
const sprite = (path: string) => ({
	type: 'sprite' as const,
	src: `/assets/${path}`,
});

/** Spine atlas is named after its folder unless atlasFile is overridden (e.g. big_wins.atlas). */
const spineAsset = (folder: string, skeleton: string, atlasFile?: string, scale = 2) => ({
	type: 'spine' as const,
	src: {
		atlas: `/assets/spines/${folder}/${atlasFile ?? `${folder.split('/').pop() ?? folder}.atlas`}`,
		skeleton: `/assets/spines/${folder}/${skeleton}.json`,
		scale,
	},
});

const symbolSprite = (file: string) => ({
	...sprite(`sprites/monkeySymbols/${file}`),
	preload: true,
});

const uiSprite = (file: string) => sprite(`monkey/ui/${file}`);

export default {
	/**
	 * Mid forest only (`jungle_bg_layer2`). The flattened `jungle_bg.png`
	 * bakes the foreground trunks, which then sit beside the swaying spine.
	 */
	jungleBackground: {
		...sprite('sprites/background/jungle_bg_layer2.png'),
		preload: true,
	},
	/** Painted sky — clouds and far hills, behind the transparent forest plate. */
	jungleSky: {
		...sprite('sprites/background/jungle_bg_layer1.png'),
		preload: true,
	},
	/** Sunny grade. Same 16:9 plate, sky → forest → framing trees → bushes → stump. */
	sunnySky: { ...sprite('sprites/background/sunny_sky.png'), preload: true },
	sunnyBack: { ...sprite('sprites/background/sunny_back.png'), preload: true },
	sunnyStump: { ...sprite('sprites/background/sunny_stump.png'), preload: true },
	/** Midnight grade. Same stack order as sunny. */
	midnightSky: { ...sprite('sprites/background/midnight_sky.png'), preload: true },
	midnightBack: { ...sprite('sprites/background/midnight_back.png'), preload: true },
	midnightStump: { ...sprite('sprites/background/midnight_stump.png'), preload: true },
	/** Nov 27 2026: flat backgrounds in the artist's style (kc-art-gen/build_newstyle_bg.py). Stump baked in. */
	kcBgDay: { ...sprite('sprites/background/kc_bg_day.webp'), preload: true },
	kcBgSunset: { ...sprite('sprites/background/kc_bg_sunset.webp'), preload: true },
	kcBgMidnight: { ...sprite('sprites/background/kc_bg_midnight.webp'), preload: true },
	kcBgParty: { ...sprite('sprites/background/kc_bg_party.webp'), preload: true },
	/** Mascot stump — same 1920×1080 plate as the jungle. */
	jungleStump: {
		...sprite('sprites/background/jungle_bg_layer5.png'),
		preload: true,
	},
	jungleSuperBackground: {
		...sprite('sprites/background/jungle_bg_super.png'),
	},
	/** Wood playfield fill — behind symbols. */
	reelBoard: sprite('sprites/reelFrame/board.png'),
	/** Brown U-frame + vines — above symbols. */
	reelBorder: sprite('sprites/reelFrame/border.png'),
	title_art: {
		...symbolSprite(logoFile()),
		preload: true,
	},
	monkeyMascot: { ...sprite('sprites/mascot/monkey.png'), preload: true },
	seeMonkey: { ...sprite('sprites/monkeySymbols/SEE.png'), preload: true },
	hearMonkey: { ...sprite('sprites/monkeySymbols/HEAR.png'), preload: true },
	speakMonkey: { ...sprite('sprites/monkeySymbols/SPEAK.png'), preload: true },
	mmMascot: spineAsset('mmMascot', 'MM_Mascot_2', 'MM_Mascot_2.atlas', 1),
	/** Gaia's Grotto top + bottom foliage frame (intro splash + bonus intro only). */
	ggFoliage: {
		...spineAsset('ggFoliage', 'cinematic-overlay', 'cinematic-overlay.atlas', 1),
		preload: true,
	},
	/** Bronze / silver / gold coin discs (`tongbi` / `yinbi` / `jinbi`). */
	coinMetal: {
		...spineAsset('coin', 'coin', 'coin.atlas', 1),
		preload: true,
	},
	/** Animated barrel wild (`mutong`). */
	barrelWild: {
		...spineAsset('barrel', 'barrel', 'barrel.atlas', 1),
		preload: true,
	},
	/** Canopy sway (`shu`) aligned to the 1920×1080 jungle plate. */
	jungleTrees: {
		...spineAsset('tree', 'tree', 'tree.atlas', 1),
		preload: true,
	},
	/** Grass sway (`Shrubbery`) on the same jungle plate, behind the trees. */
	jungleBush: {
		...spineAsset('bush', 'bush', 'bush.atlas', 1),
		preload: true,
	},
	/** See-bonus canopy. Day `shu` loop; atlas is the sunny tree plate. */
	sunnyJungleTrees: {
		...spineAsset('treeSunny', 'tree', 'tree.atlas', 1),
		preload: true,
	},
	/** See-bonus shrubs. Day `Shrubbery` loop; atlas is the sunny bush plate. */
	sunnyJungleBush: {
		...spineAsset('bushSunny', 'bush', 'bush.atlas', 1),
		preload: true,
	},
	/** Hear-bonus canopy. Day `shu` loop; atlas is the midnight tree plate. */
	midnightJungleTrees: {
		...spineAsset('treeMidnight', 'tree', 'tree.atlas', 1),
		preload: true,
	},
	/** Hear-bonus shrubs. Day `Shrubbery` loop; atlas is the midnight bush plate. */
	midnightJungleBush: {
		...spineAsset('bushMidnight', 'bush', 'bush.atlas', 1),
		preload: true,
	},
	/**
	 * Nov 28 2026 art pack: every board symbol is a Spine with `idle`, `landing` and `activation`.
	 * Silver and bronze coins are the gold coin recoloured (scripts/import-kc-art-pack.py).
	 */
	kcSymT: { ...spineAsset('kcSymbols/10', '10', undefined, 1), preload: true },
	kcSymJ: { ...spineAsset('kcSymbols/J', 'J', undefined, 1), preload: true },
	kcSymQ: { ...spineAsset('kcSymbols/Q', 'Q', undefined, 1), preload: true },
	kcSymK: { ...spineAsset('kcSymbols/K', 'K', undefined, 1), preload: true },
	kcSymA: { ...spineAsset('kcSymbols/A', 'A', undefined, 1), preload: true },
	kcSymGR: { ...spineAsset('kcSymbols/GR', 'GR', undefined, 1), preload: true },
	kcSymOR: { ...spineAsset('kcSymbols/OR', 'OR', undefined, 1), preload: true },
	kcSymLE: { ...spineAsset('kcSymbols/LE', 'LE', undefined, 1), preload: true },
	kcSymBA: { ...spineAsset('kcSymbols/BA', 'BA', undefined, 1), preload: true },
	kcSymCO: { ...spineAsset('kcSymbols/CO', 'CO', undefined, 1), preload: true },
	kcSymW: { ...spineAsset('kcSymbols/W', 'W', undefined, 1), preload: true },
	kcSymCG: { ...spineAsset('kcSymbols/CG', 'CG', undefined, 1), preload: true },
	kcSymCS: { ...spineAsset('kcSymbols/CS', 'CG', 'CG.atlas', 1), preload: true },
	kcSymCB: { ...spineAsset('kcSymbols/CB', 'CG', 'CG.atlas', 1), preload: true },
	kcSymCL: { ...spineAsset('kcSymbols/CL', 'CL', undefined, 1), preload: true },
	kcSymCLEmpty: { ...spineAsset('kcSymbols/CL-empty', 'CL-empty', undefined, 1), preload: true },
	/** Vine frame with swaying leaves (`idle`). */
	kcReelBorder: { ...spineAsset('kcFrame', 'reel_border', 'reel_border.atlas', 1), preload: true },
	/** Win banners: `big`, `super`, `mega`, `epic`, `max`, `total`. */
	kcWin: { ...spineAsset('kcWin', 'win', 'win.atlas', 1), preload: true },
	sparkleFx: sprite('sprites/fx/sparkle.png'),
	LE: symbolSprite('LE.png'),
	CO: symbolSprite('CO.png'),
	OR: symbolSprite('OR.png'),
	GR: symbolSprite('GR.png'),
	BA: symbolSprite('BA.png'),
	T: symbolSprite('T.png'),
	J: symbolSprite('J.png'),
	Q: symbolSprite('Q.png'),
	K: symbolSprite('K.png'),
	A: symbolSprite('A.png'),
	CB: symbolSprite('CB.png'),
	CS: symbolSprite('CS.png'),
	CG: symbolSprite('CG.png'),
	/** Coin power — MULTI (legacy single frame). */
	XM: symbolSprite('XM.png'),
	/** MULTI spawn — hollow black eyes. */
	XM_hollow: symbolSprite('XM_hollow.png'),
	/** MULTI eyes — low (2/3/4). */
	XM_green: symbolSprite('XM_green.png'),
	/** MULTI eyes — mid (5/10). */
	XM_yellow: symbolSprite('XM_yellow.png'),
	/** MULTI eyes — high (20). */
	XM_red: symbolSprite('XM_red.png'),
	/** Coin power — COLLECTOR pot (full). */
	CL: symbolSprite('CL.png'),
	/** Coin power — COLLECTOR pot (empty / idle). */
	CL_empty: symbolSprite('CL_empty.png'),
	W: symbolSprite('W.png'),
	EXPLODED_W: symbolSprite('EXPLODED_W.png'),
	ST: symbolSprite('ST.png'),
	/** Tumble poof. Still mounted from symbol `explosion` states. */
	explosion: spineAsset('symbols3', 'explosion', 'symbols3.atlas'),
	/** Multiplier-grid pay frame. Still mounted from MultiplierGrid. */
	anticipation: spineAsset('anticipation', 'anticipation'),
	bigwin: spineAsset('bigwin', 'mm_bigwin', 'big_wins.atlas'),
	sound: {
		type: 'audio',
		src: '/assets/audio/sounds.json',
		preload: true,
	},
	bonus_button: {
		...uiSprite('bonus_button.png'),
		preload: true,
	},
	btn_spin: {
		...uiSprite('btn_spin.png'),
		preload: true,
	},
	btn_autospin: {
		...uiSprite('btn_autospin.png'),
		preload: true,
	},
	btn_turbo: {
		...uiSprite('btn_turbo.png'),
		preload: true,
	},
	btn_disable: {
		...uiSprite('btn_disable.png'),
		preload: true,
	},
	/** Playfield activation meter track (top slot, same canvas as the frame). */
	progress_bar: {
		...uiSprite('progress_bar.png'),
		preload: true,
	},
	/** Playfield activation meter fill (green→yellow, left→right). */
	progress_bar_fill: {
		...uiSprite('progress_bar_fill.png'),
		preload: true,
	},
	win_popup_big: uiSprite('win_popup_big.png'),
	win_popup_super: uiSprite('win_popup_super.png'),
	win_popup_mega: uiSprite('win_popup_mega.png'),
	win_popup_epic: uiSprite('win_popup_epic.png'),
	label_total_win_tier1: uiSprite('label_total_win_tier1.png'),
	label_total_win_tier2: uiSprite('label_total_win_tier2.png'),
	label_total_win_tier3: uiSprite('label_total_win_tier3.png'),
	intro_card_10000x: uiSprite('intro_card_10000x.png'),
	/** Gaia's Grotto UI chrome (panels, buttons, icons, sliders). Trifecta owns both games. */
	ggUiLogo: { ...sprite('gg-ui/logo.svg'), preload: true },
	ggUiLogoDisable: { ...sprite('gg-ui/bonus-button-disable.svg'), preload: true },
	ggUiPanelInfo: { ...sprite('gg-ui/panel-info.svg'), preload: true },
	ggUiPanelBet: { ...sprite('gg-ui/panel-bet.svg'), preload: true },
	ggUiSpin: { ...sprite('gg-ui/spin.svg'), preload: true },
	ggUiStop: { ...sprite('gg-ui/stop.svg'), preload: true },
	ggUiPanelBonus: { ...sprite('gg-ui/panel-bonus.svg'), preload: true },
	ggUiIconMenuLarge: { ...sprite('gg-ui/icon-menu-large.svg'), preload: true },
	ggUiIconTurboLarge: { ...sprite('gg-ui/icon-turbo-large.svg'), preload: true },
	ggUiMobileLogo: { ...sprite('gg-ui/mobile-logo.svg'), preload: true },
	ggUiMobileLogoDisable: { ...sprite('gg-ui/mobile-bonus-button-blank.svg'), preload: true },
	ggUiMobilePanel: { ...sprite('gg-ui/mobile-panel.svg'), preload: true },
	ggUiMobileMenu: { ...sprite('gg-ui/mobile-menu.svg'), preload: true },
	ggUiMobileSpin: { ...sprite('gg-ui/mobile-spin.svg'), preload: true },
	ggUiMobilePanelBonus: { ...sprite('gg-ui/mobile-panel-bonus.svg'), preload: true },
	ggUiIconMenu: { ...sprite('gg-ui/icon-menu.svg'), preload: true },
	ggUiIconBetUp: { ...sprite('gg-ui/icon-bet-up.svg'), preload: true },
	ggUiIconBetDown: { ...sprite('gg-ui/icon-bet-down.svg'), preload: true },
	ggUiIconAuto: { ...sprite('gg-ui/icon-auto.svg'), preload: true },
	ggUiIconTurbo: { ...sprite('gg-ui/icon-turbo.svg'), preload: true },
	ggUiIconMusic: { ...sprite('gg-ui/icon-music.svg'), preload: true },
	ggUiIconMusicOff: { ...sprite('gg-ui/icon-music-off.svg'), preload: true },
	ggUiIconSound: { ...sprite('gg-ui/icon-sound.svg'), preload: true },
	ggUiIconSoundOff: { ...sprite('gg-ui/icon-sound-off.svg'), preload: true },
	ggUiIconInfo: { ...sprite('gg-ui/icon-info.svg'), preload: true },
	ggUiIconInfinity: { ...sprite('gg-ui/icon-infinity.svg'), preload: true },
	ggUiIconClose: { ...sprite('gg-ui/icon-close.webp'), preload: true },
	ggUiIconBolt: { ...sprite('gg-ui/icon-bolt.webp'), preload: true },
	ggBonusBuyStep: { ...sprite('gg-ui/step.webp'), preload: true },
	/** VA1 buy cards: KC jungle scenes per card (see ggUi/offers.ts `backdrop`). */
	kcCardDesktopLobby: { ...sprite('kc-cards/bg-desktop-lobby.png'), preload: true },
	kcCardDesktopFeature: { ...sprite('kc-cards/bg-desktop-feature.png'), preload: true },
	kcCardDesktopPeak: { ...sprite('kc-cards/bg-desktop-peak.png'), preload: true },
	kcCardDesktopSee: { ...sprite('kc-cards/bg-desktop-see.png'), preload: true },
	kcCardDesktopHear: { ...sprite('kc-cards/bg-desktop-hear.png'), preload: true },
	kcCardDesktopGamble: { ...sprite('kc-cards/bg-desktop-gamble.png'), preload: true },
	kcCardMobileLobby: { ...sprite('kc-cards/bg-mobile-lobby.png'), preload: true },
	kcCardMobileFeature: { ...sprite('kc-cards/bg-mobile-feature.png'), preload: true },
	kcCardMobilePeak: { ...sprite('kc-cards/bg-mobile-peak.png'), preload: true },
	kcCardMobileSee: { ...sprite('kc-cards/bg-mobile-see.png'), preload: true },
	kcCardMobileHear: { ...sprite('kc-cards/bg-mobile-hear.png'), preload: true },
	kcCardMobileGamble: { ...sprite('kc-cards/bg-mobile-gamble.png'), preload: true },
	kcCardConfirmLobby: { ...sprite('kc-cards/bg-confirm-lobby.png'), preload: true },
	kcCardConfirmFeature: { ...sprite('kc-cards/bg-confirm-feature.png'), preload: true },
	kcCardConfirmPeak: { ...sprite('kc-cards/bg-confirm-peak.png'), preload: true },
	kcCardConfirmSee: { ...sprite('kc-cards/bg-confirm-see.png'), preload: true },
	kcCardConfirmHear: { ...sprite('kc-cards/bg-confirm-hear.png'), preload: true },
	kcCardConfirmGamble: { ...sprite('kc-cards/bg-confirm-gamble.png'), preload: true },
	/** Nov 21 AI card art (kc-art-gen/build_cards.py): two versions, picked via cardArt.svelte.ts. */
	kcGen1CardDesktopLobby: { ...sprite('kc-cards/gen1/bg-desktop-lobby.webp'), preload: true },
	kcGen1CardDesktopFeature: { ...sprite('kc-cards/gen1/bg-desktop-feature.webp'), preload: true },
	kcGen1CardDesktopPeak: { ...sprite('kc-cards/gen1/bg-desktop-peak.webp'), preload: true },
	kcGen1CardDesktopSee: { ...sprite('kc-cards/gen1/bg-desktop-see.webp'), preload: true },
	kcGen1CardDesktopHear: { ...sprite('kc-cards/gen1/bg-desktop-hear.webp'), preload: true },
	kcGen1CardDesktopGamble: { ...sprite('kc-cards/gen1/bg-desktop-gamble.webp'), preload: true },
	kcGen1CardMobileLobby: { ...sprite('kc-cards/gen1/bg-mobile-lobby.webp'), preload: true },
	kcGen1CardMobileFeature: { ...sprite('kc-cards/gen1/bg-mobile-feature.webp'), preload: true },
	kcGen1CardMobilePeak: { ...sprite('kc-cards/gen1/bg-mobile-peak.webp'), preload: true },
	kcGen1CardMobileSee: { ...sprite('kc-cards/gen1/bg-mobile-see.webp'), preload: true },
	kcGen1CardMobileHear: { ...sprite('kc-cards/gen1/bg-mobile-hear.webp'), preload: true },
	kcGen1CardMobileGamble: { ...sprite('kc-cards/gen1/bg-mobile-gamble.webp'), preload: true },
	kcGen1CardConfirmLobby: { ...sprite('kc-cards/gen1/bg-confirm-lobby.webp'), preload: true },
	kcGen1CardConfirmFeature: { ...sprite('kc-cards/gen1/bg-confirm-feature.webp'), preload: true },
	kcGen1CardConfirmPeak: { ...sprite('kc-cards/gen1/bg-confirm-peak.webp'), preload: true },
	kcGen1CardConfirmSee: { ...sprite('kc-cards/gen1/bg-confirm-see.webp'), preload: true },
	kcGen1CardConfirmHear: { ...sprite('kc-cards/gen1/bg-confirm-hear.webp'), preload: true },
	kcGen1CardConfirmGamble: { ...sprite('kc-cards/gen1/bg-confirm-gamble.webp'), preload: true },
	kcGen1IntroSee: { ...sprite('kc-intro/gen1/see.webp'), preload: true },
	kcGen1IntroHear: { ...sprite('kc-intro/gen1/hear.webp'), preload: true },
	kcGen1IntroSpeak: { ...sprite('kc-intro/gen1/speak.webp'), preload: true },
	kcGen2CardDesktopLobby: { ...sprite('kc-cards/gen2/bg-desktop-lobby.webp'), preload: true },
	kcGen2CardDesktopFeature: { ...sprite('kc-cards/gen2/bg-desktop-feature.webp'), preload: true },
	kcGen2CardDesktopPeak: { ...sprite('kc-cards/gen2/bg-desktop-peak.webp'), preload: true },
	kcGen2CardDesktopSee: { ...sprite('kc-cards/gen2/bg-desktop-see.webp'), preload: true },
	kcGen2CardDesktopHear: { ...sprite('kc-cards/gen2/bg-desktop-hear.webp'), preload: true },
	kcGen2CardDesktopGamble: { ...sprite('kc-cards/gen2/bg-desktop-gamble.webp'), preload: true },
	kcGen2CardMobileLobby: { ...sprite('kc-cards/gen2/bg-mobile-lobby.webp'), preload: true },
	kcGen2CardMobileFeature: { ...sprite('kc-cards/gen2/bg-mobile-feature.webp'), preload: true },
	kcGen2CardMobilePeak: { ...sprite('kc-cards/gen2/bg-mobile-peak.webp'), preload: true },
	kcGen2CardMobileSee: { ...sprite('kc-cards/gen2/bg-mobile-see.webp'), preload: true },
	kcGen2CardMobileHear: { ...sprite('kc-cards/gen2/bg-mobile-hear.webp'), preload: true },
	kcGen2CardMobileGamble: { ...sprite('kc-cards/gen2/bg-mobile-gamble.webp'), preload: true },
	kcGen2CardConfirmLobby: { ...sprite('kc-cards/gen2/bg-confirm-lobby.webp'), preload: true },
	kcGen2CardConfirmFeature: { ...sprite('kc-cards/gen2/bg-confirm-feature.webp'), preload: true },
	kcGen2CardConfirmPeak: { ...sprite('kc-cards/gen2/bg-confirm-peak.webp'), preload: true },
	kcGen2CardConfirmSee: { ...sprite('kc-cards/gen2/bg-confirm-see.webp'), preload: true },
	kcGen2CardConfirmHear: { ...sprite('kc-cards/gen2/bg-confirm-hear.webp'), preload: true },
	kcGen2CardConfirmGamble: { ...sprite('kc-cards/gen2/bg-confirm-gamble.webp'), preload: true },
	kcGen2IntroSee: { ...sprite('kc-intro/gen2/see.webp'), preload: true },
	kcGen2IntroHear: { ...sprite('kc-intro/gen2/hear.webp'), preload: true },
	kcGen2IntroSpeak: { ...sprite('kc-intro/gen2/speak.webp'), preload: true },
	/** Nov 27 2026: cards and intro heroes redrawn in the artist's style (kc-art-gen/gen8.sh, gen9.sh). */
	kcGen3CardDesktopLobby: { ...sprite('kc-cards/gen3/bg-desktop-lobby.webp'), preload: true },
	kcGen3CardDesktopFeature: { ...sprite('kc-cards/gen3/bg-desktop-feature.webp'), preload: true },
	kcGen3CardDesktopPeak: { ...sprite('kc-cards/gen3/bg-desktop-peak.webp'), preload: true },
	kcGen3CardDesktopSee: { ...sprite('kc-cards/gen3/bg-desktop-see.webp'), preload: true },
	kcGen3CardDesktopHear: { ...sprite('kc-cards/gen3/bg-desktop-hear.webp'), preload: true },
	kcGen3CardDesktopGamble: { ...sprite('kc-cards/gen3/bg-desktop-gamble.webp'), preload: true },
	kcGen3CardMobileLobby: { ...sprite('kc-cards/gen3/bg-mobile-lobby.webp'), preload: true },
	kcGen3CardMobileFeature: { ...sprite('kc-cards/gen3/bg-mobile-feature.webp'), preload: true },
	kcGen3CardMobilePeak: { ...sprite('kc-cards/gen3/bg-mobile-peak.webp'), preload: true },
	kcGen3CardMobileSee: { ...sprite('kc-cards/gen3/bg-mobile-see.webp'), preload: true },
	kcGen3CardMobileHear: { ...sprite('kc-cards/gen3/bg-mobile-hear.webp'), preload: true },
	kcGen3CardMobileGamble: { ...sprite('kc-cards/gen3/bg-mobile-gamble.webp'), preload: true },
	kcGen3CardConfirmLobby: { ...sprite('kc-cards/gen3/bg-confirm-lobby.webp'), preload: true },
	kcGen3CardConfirmFeature: { ...sprite('kc-cards/gen3/bg-confirm-feature.webp'), preload: true },
	kcGen3CardConfirmPeak: { ...sprite('kc-cards/gen3/bg-confirm-peak.webp'), preload: true },
	kcGen3CardConfirmSee: { ...sprite('kc-cards/gen3/bg-confirm-see.webp'), preload: true },
	kcGen3CardConfirmHear: { ...sprite('kc-cards/gen3/bg-confirm-hear.webp'), preload: true },
	kcGen3CardConfirmGamble: { ...sprite('kc-cards/gen3/bg-confirm-gamble.webp'), preload: true },
	kcGen3IntroSee: { ...sprite('kc-intro/gen3/see.webp'), preload: true },
	kcGen3IntroHear: { ...sprite('kc-intro/gen3/hear.webp'), preload: true },
	kcGen3IntroSpeak: { ...sprite('kc-intro/gen3/speak.webp'), preload: true },
	kcCardTrifectaCoins: { ...sprite('kc-cards/trifecta-coins.png'), preload: true },
	ggBgDesktopLobby: { ...sprite('gg-ui/bg-desktop-lobby.png'), preload: true },
	ggBgDesktopFeature: { ...sprite('gg-ui/bg-desktop-feature.png'), preload: true },
	ggBgDesktopPeak: { ...sprite('gg-ui/bg-desktop-peak.png'), preload: true },
	ggBgDesktopSee: { ...sprite('gg-ui/bg-desktop-see.png'), preload: true },
	ggBgDesktopHear: { ...sprite('gg-ui/bg-desktop-hear.png'), preload: true },
	ggBgDesktopGamble: { ...sprite('gg-ui/bg-desktop-gamble.png'), preload: true },
	ggBgMobileLobby: { ...sprite('gg-ui/bg-mobile-lobby.png'), preload: true },
	ggBgMobileFeature: { ...sprite('gg-ui/bg-mobile-feature.png'), preload: true },
	ggBgMobilePeak: { ...sprite('gg-ui/bg-mobile-peak.png'), preload: true },
	ggBgMobileSee: { ...sprite('gg-ui/bg-mobile-see.png'), preload: true },
	ggBgMobileHear: { ...sprite('gg-ui/bg-mobile-hear.png'), preload: true },
	ggBgMobileGamble: { ...sprite('gg-ui/bg-mobile-gamble.png'), preload: true },
	ggBgConfirmLobby: { ...sprite('gg-ui/bg-confirm-lobby.png'), preload: true },
	ggBgConfirmFeature: { ...sprite('gg-ui/bg-confirm-feature.png'), preload: true },
	ggBgConfirmPeak: { ...sprite('gg-ui/bg-confirm-peak.png'), preload: true },
	ggBgConfirmSee: { ...sprite('gg-ui/bg-confirm-see.png'), preload: true },
	ggBgConfirmHear: { ...sprite('gg-ui/bg-confirm-hear.png'), preload: true },
	ggBgConfirmGamble: { ...sprite('gg-ui/bg-confirm-gamble.png'), preload: true },
} as const;
