<script lang="ts" module>
	import type { BonusUpgradeContent } from '../game/bonusIntroContent';

	export type EmitterEventFreeSpinIntro =
		| { type: 'freeSpinIntroShow'; tier?: number }
		/**
		 * beforeOpen runs once the card is out and the cover is at full, just before the
		 * curtain opens: the caller switches to the bonus UI there (VA1: UI already on screen).
		 */
		| { type: 'freeSpinIntroHide'; beforeOpen?: () => void }
		| { type: 'freeSpinIntroSkip' }
		| { type: 'freeSpinIntroUpdate'; totalFreeSpins: number; tier?: number }
		/**
		 * Mid-bonus upgrade card (option B, press to continue). Call with the curtain shut and
		 * the playfield hidden under it. Resolves after the press, once the card is out and the
		 * curtain cover is back at full: the curtain stays shut so the caller can switch the
		 * background under it and then open it.
		 */
		| { type: 'bonusUpgradeCardShow'; content: BonusUpgradeContent };
</script>

<script lang="ts">
	import * as PIXI from 'pixi.js';
	import { onDestroy } from 'svelte';
	import { Tween } from 'svelte/motion';

	import { MainContainer } from 'components-layout';
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { waitForResolve, waitForTimeout } from 'utils-shared/wait';

	import { getContext } from '../game/context';
	import { GG_INTRO_CARD, ggEaseOutCubic } from '../game/ggTransitions';
	import {
		bonusIntroContentForTier,
		bonusIntroSpinsLabel,
		type BonusIntroContent,
	} from '../game/bonusIntroContent';
	import { bonusScreenAnimMs } from '../game/bonusScreenWait';
	import {
		BONUS_INTRO_DESC_SIZE,
		BONUS_INTRO_DESC_WRAP,
		BONUS_INTRO_GROUP_GAP,
		BONUS_INTRO_IMAGE_SIZE,
		BONUS_INTRO_SPINS_DESC_GAP,
		BONUS_INTRO_SPINS_SIZE,
		BONUS_INTRO_TITLE_SIZE,
		BONUS_UPGRADE_DESC_SIZE,
		BONUS_UPGRADE_GOLD,
		BONUS_UPGRADE_GROUP_GAP,
		BONUS_UPGRADE_IMAGE_SIZE,
		BONUS_UPGRADE_KICKER_GAP,
		BONUS_UPGRADE_KICKER_SIZE,
		BONUS_UPGRADE_SPINS_SIZE,
		BONUS_UPGRADE_TITLE_SIZE,
		bonusIntroLayoutCenter,
	} from '../game/bonusIntroLayout';
	import { getGameLayoutProfile } from '../game/responsiveProfile.svelte';
	import {
		BONUS_INTRO_PLAYFIELD_ALPHA,
		resetBonusIntroPresentation,
		stateBonusIntro,
	} from '../game/bonusIntroPresentation.svelte';
	import { ensureIntroFredokaFont } from '../game/introFont';
	import { getPixiTextResolution } from '../game/pixiTextCrisp';
	import BonusIntroTierHero from './BonusIntroTierHero.svelte';
	import PressToContinue from './PressToContinue.svelte';
	import GgFoliage from './GgFoliage.svelte';

	const context = getContext();

	let show = $state(false);
	let content = $state<BonusIntroContent | null>(null);
	let spinsLabel = $state('');
	let oncomplete = $state(() => {});
	let fontReady = $state(false);
	let pressReady = $state(false);
	/** Set while the mid-bonus upgrade card is up (null for the normal bonus intro). */
	let upgrade = $state<BonusUpgradeContent | null>(null);

	const playfieldTween = new Tween(1);
	const bgTween = new Tween(0);
	const overlayTween = new Tween(0);
	/** VA1: GG foliage `exit` clip (0.47 s) plays as the card fades out. */
	let foliageExiting = $state(false);
	/** VA9: GG foliage `exit` clip is 0.47 s; the board comes in over the same beat. */
	const FOLIAGE_EXIT_MS = 560;
	/** GG `Zg`: the continue prompt's own fade. */
	const ctaTween = new Tween(0);
	let introTweensSynced = false;

	const main = $derived(context.stateLayoutDerived.mainLayout());
	const profile = $derived(getGameLayoutProfile());
	const textRes = getPixiTextResolution();

	const titleStyle = {
		fontFamily: 'Fredoka',
		fontSize: BONUS_INTRO_TITLE_SIZE,
		fontWeight: '700' as const,
		fill: 0xffffff,
		align: 'center' as const,
		stroke: { color: 0x000000, width: 6, alpha: 1 },
		dropShadow: {
			alpha: 0.85,
			angle: Math.PI / 2,
			blur: 0,
			color: 0x000000,
			distance: 10,
		},
	};

	const spinsStyle = {
		fontFamily: 'Fredoka',
		fontSize: BONUS_INTRO_SPINS_SIZE,
		fontWeight: '700' as const,
		fill: 0xffffff,
		align: 'center' as const,
		stroke: { color: 0x000000, width: 6, alpha: 1 },
		dropShadow: {
			alpha: 0.85,
			angle: Math.PI / 2,
			blur: 0,
			color: 0x000000,
			distance: 10,
		},
	};

	const descriptionStyle = {
		fontFamily: 'Fredoka',
		fontSize: BONUS_INTRO_DESC_SIZE,
		fontWeight: '600' as const,
		fill: 0xffffff,
		align: 'center' as const,
		lineHeight: BONUS_INTRO_DESC_SIZE * 1.35,
		wordWrap: true,
		wordWrapWidth: BONUS_INTRO_DESC_WRAP,
		stroke: { color: 0x000000, width: 2, alpha: 1 },
		dropShadow: {
			alpha: 0.85,
			angle: Math.PI / 2,
			blur: 0,
			color: 0x000000,
			distance: 2,
		},
	};

	const titleBlockH = Math.round(BONUS_INTRO_TITLE_SIZE * 1.15);
	const spinsBlockH = Math.round(BONUS_INTRO_SPINS_SIZE * 1.15);
	const descLineH = Math.round(BONUS_INTRO_DESC_SIZE * 1.35);
	const descBlockH = descLineH * 3;
	const spinsDescGroupH = spinsBlockH + BONUS_INTRO_SPINS_DESC_GAP + descBlockH;
	const introImageSize = BONUS_INTRO_IMAGE_SIZE;
	const groupContentH =
		titleBlockH + BONUS_INTRO_GROUP_GAP + introImageSize + BONUS_INTRO_GROUP_GAP + spinsDescGroupH;
	// Upgrade card stack (upgrade_card_v1 option B): gold BONUS UPGRADE kicker, then
	// "FROM › TO" with a drawn gold chevron (Fredoka has no arrow glyph), the destination
	// tier hero, "+N FREE SPINS" and a two-line "what changed" body.
	const upKickerBlockH = Math.round(BONUS_UPGRADE_KICKER_SIZE * 1.15);
	const upTitleBlockH = Math.round(BONUS_UPGRADE_TITLE_SIZE * 1.2);
	const upSpinsBlockH = Math.round(BONUS_UPGRADE_SPINS_SIZE * 1.15);
	const upDescBlockH = Math.round(BONUS_UPGRADE_DESC_SIZE * 1.35) * 2;
	const upGroupH =
		upKickerBlockH +
		BONUS_UPGRADE_KICKER_GAP +
		upTitleBlockH +
		BONUS_UPGRADE_GROUP_GAP +
		BONUS_UPGRADE_IMAGE_SIZE +
		BONUS_UPGRADE_GROUP_GAP +
		upSpinsBlockH +
		BONUS_INTRO_SPINS_DESC_GAP +
		upDescBlockH;
	const upTop = Math.round(-upGroupH * 0.5);
	const upKickerY = Math.round(upTop + upKickerBlockH * 0.5);
	const upTitleY = Math.round(upTop + upKickerBlockH + BONUS_UPGRADE_KICKER_GAP + upTitleBlockH * 0.5);
	const upImageTop = upTop + upKickerBlockH + BONUS_UPGRADE_KICKER_GAP + upTitleBlockH + BONUS_UPGRADE_GROUP_GAP;
	const upImageY = Math.round(upImageTop + BONUS_UPGRADE_IMAGE_SIZE * 0.5);
	const upSpinsTop = upImageTop + BONUS_UPGRADE_IMAGE_SIZE + BONUS_UPGRADE_GROUP_GAP;
	const upSpinsY = Math.round(upSpinsTop + upSpinsBlockH * 0.5);
	const upDescY = Math.round(upSpinsTop + upSpinsBlockH + BONUS_INTRO_SPINS_DESC_GAP + upDescBlockH * 0.5);

	const upChevW = Math.round(BONUS_UPGRADE_TITLE_SIZE * 0.42);
	const upChevGap = Math.round(BONUS_UPGRADE_TITLE_SIZE * 0.22);
	const upChevH = Math.round(BONUS_UPGRADE_TITLE_SIZE * 0.46);
	const upChevThick = Math.round(BONUS_UPGRADE_TITLE_SIZE * 0.12);

	const upKickerStyle = {
		...titleStyle,
		fontSize: BONUS_UPGRADE_KICKER_SIZE,
		fill: BONUS_UPGRADE_GOLD,
		stroke: { color: 0x000000, width: 4, alpha: 1 },
		dropShadow: { ...titleStyle.dropShadow, distance: 6 },
	};
	const upTitleStyle = {
		...titleStyle,
		fontSize: BONUS_UPGRADE_TITLE_SIZE,
		dropShadow: { ...titleStyle.dropShadow, distance: 8 },
	};
	const upSpinsStyle = {
		...spinsStyle,
		fontSize: BONUS_UPGRADE_SPINS_SIZE,
		stroke: { color: 0x000000, width: 5, alpha: 1 },
		dropShadow: { ...spinsStyle.dropShadow, distance: 8 },
	};
	const upDescStyle = {
		...descriptionStyle,
		fontSize: BONUS_UPGRADE_DESC_SIZE,
		lineHeight: BONUS_UPGRADE_DESC_SIZE * 1.35,
	};

	const upTitleWidths = $derived.by(() => {
		if (!upgrade || !fontReady) return { left: 0, right: 0 };
		const style = new PIXI.TextStyle(upTitleStyle);
		return {
			left: PIXI.CanvasTextMetrics.measureText(upgrade.fromTitle, style).width,
			right: PIXI.CanvasTextMetrics.measureText(upgrade.toTitle, style).width,
		};
	});
	const upTitleTotalW = $derived(
		upTitleWidths.left + upChevGap + upChevW + upChevGap + upTitleWidths.right,
	);
	const upLeftX = $derived(Math.round(-upTitleTotalW * 0.5));
	const upChevX = $derived(Math.round(upLeftX + upTitleWidths.left + upChevGap));
	const upRightX = $derived(upChevX + upChevW + upChevGap);

	const drawUpChevron = (g: PIXI.Graphics) => {
		const half = upChevH * 0.5;
		const strokes: [number, number][] = [
			[upChevThick + 4, 0x000000],
			[upChevThick, BONUS_UPGRADE_GOLD],
		];
		for (const [width, color] of strokes) {
			g.beginPath();
			g.moveTo(0, -half).lineTo(upChevW, 0).lineTo(0, half);
			g.stroke({ width, color, cap: 'round', join: 'round' });
		}
	};

	const portraitGroupTopPad = $derived(profile.safeArea.top + Math.round(main.height * 0.08));
	const portraitGroupBottomPad = $derived(profile.safeArea.bottom + Math.round(main.height * 0.16));
	const portraitGroupAvailableH = $derived(
		Math.max(1, main.height - portraitGroupTopPad - portraitGroupBottomPad),
	);
	const activeGroupH = $derived(upgrade ? upGroupH : groupContentH);
	const activeContentW = $derived(
		upgrade ? Math.max(BONUS_INTRO_DESC_WRAP, upTitleTotalW) : BONUS_INTRO_DESC_WRAP,
	);
	const widthScale = $derived(Math.min(1, (main.width * 0.86) / activeContentW));
	const portraitGroupScale = $derived(
		Math.min(1, portraitGroupAvailableH / activeGroupH, widthScale),
	);
	const desktopAvailableH = $derived(Math.max(1, Math.round(main.height * 0.7)));
	const desktopScale = $derived(
		Math.min(1, desktopAvailableH / activeGroupH, widthScale),
	);
	const layout = $derived.by(() => {
		if (profile.mode === 'portrait') {
			return {
				x: Math.round(main.width * 0.5),
				y: Math.round(portraitGroupTopPad + portraitGroupAvailableH * 0.5),
				scale: portraitGroupScale,
			};
		}
		const center = bonusIntroLayoutCenter(main.width, main.height);
		return {
			x: center.x,
			y: center.y,
			scale: desktopScale,
		};
	});

	const groupTopY = Math.round(-groupContentH * 0.5);
	const titleY = Math.round(groupTopY + titleBlockH * 0.5);
	const imageY = Math.round(groupTopY + titleBlockH + BONUS_INTRO_GROUP_GAP + introImageSize * 0.5);
	const spinsDescTopY = Math.round(
		groupTopY + titleBlockH + BONUS_INTRO_GROUP_GAP + introImageSize + BONUS_INTRO_GROUP_GAP,
	);
	const spinsY = Math.round(spinsDescTopY + spinsBlockH * 0.5);
	const descriptionY = Math.round(
		spinsDescTopY + spinsBlockH + BONUS_INTRO_SPINS_DESC_GAP + descBlockH * 0.5,
	);

	$effect(() => {
		if (!stateBonusIntro.active) {
			introTweensSynced = false;
			return;
		}
		if (
			!introTweensSynced &&
			stateBonusIntro.active &&
			stateBonusIntro.overlayAlpha <= 0.01
		) {
			playfieldTween.set(0, { duration: 0 });
			bgTween.set(stateBonusIntro.backgroundBlend, { duration: 0 });
			overlayTween.set(0, { duration: 0 });
			introTweensSynced = true;
		}
		stateBonusIntro.playfieldAlpha = playfieldTween.current;
		stateBonusIntro.backgroundBlend = bgTween.current;
		stateBonusIntro.overlayAlpha = overlayTween.current;
	});

	const assetsReadyUnderBlack = () =>
		stateBonusIntro.active && stateBonusIntro.overlayAlpha <= 0.01;

	/**
	 * GG bonus intro card in (live GG build `s4e`, game.pretty.js 66999-67034; timings `Ya`):
	 * backdrop dims in over dimInMs, content fades in over contentInMs after it, and the
	 * continue prompt arrives at ctaMs over ctaInMs, all easeOutCubic.
	 * KC deviation (darken, never see-through): GG dims its backdrop in while the curtain is
	 * still closing, so the board shows through it for 220 ms. KC starts the dim once the
	 * curtain is shut, which makes it a fade from dark to the bonus scene (board hidden).
	 */
	const playCardIn = async () => {
		const dimMs = bonusScreenAnimMs(GG_INTRO_CARD.dimInMs);
		overlayTween.set(0, { duration: 0 });
		ctaTween.set(0, { duration: 0 });
		void context.eventEmitter.broadcastAsync({
			type: 'blackScreenCover',
			alpha: 0,
			durationMs: GG_INTRO_CARD.dimInMs,
		});
		const content = overlayTween.set(1, {
			delay: dimMs,
			duration: bonusScreenAnimMs(GG_INTRO_CARD.contentInMs),
			easing: ggEaseOutCubic,
		});
		await waitForTimeout(bonusScreenAnimMs(GG_INTRO_CARD.ctaMs));
		pressReady = true;
		await Promise.all([
			content,
			ctaTween.set(1, { duration: bonusScreenAnimMs(GG_INTRO_CARD.ctaInMs), easing: ggEaseOutCubic }),
		]);
	};

	const fadePresentationIn = async (tier: number) => {
		stateBonusIntro.tier = tier;
		foliageExiting = false;

		if (assetsReadyUnderBlack()) {
			playfieldTween.set(stateBonusIntro.playfieldAlpha, { duration: 0 });
			bgTween.set(stateBonusIntro.backgroundBlend, { duration: 0 });
			await playCardIn();
			return;
		}

		// Fallback (intro state not prepared under black, e.g. a late asset load):
		// cover with the curtain first (no-op if already shut), hide the board under it (Q2),
		// then reveal the card exactly like the normal path.
		await context.eventEmitter.broadcastAsync({ type: 'blackScreenFadeIn' });
		stateBonusIntro.active = true;
		playfieldTween.set(BONUS_INTRO_PLAYFIELD_ALPHA, { duration: 0 });
		bgTween.set(0, { duration: 0 });
		overlayTween.set(0, { duration: 0 });
		stateBonusIntro.playfieldAlpha = BONUS_INTRO_PLAYFIELD_ALPHA;
		stateBonusIntro.backgroundBlend = 0;
		stateBonusIntro.overlayAlpha = 0;
		introTweensSynced = true;
		await playCardIn();
	};

	/**
	 * GG bonus intro card out (live GG build `hoe` + `c4e`, game.pretty.js 66975-66984,
	 * 67072-67077): content and prompt out over contentOutMs, then the backdrop dims out over
	 * dimOutMs onto the shut curtain, which then holds and opens (GG_CURTAIN).
	 * KC deviation (board stays hidden, never see-through): GG starts opening the curtain
	 * while its backdrop is still fading, so the board ghosts in through it. KC lets the dim
	 * finish first, shows the board under the full cover, then opens the curtain.
	 */
	const fadePresentationOut = async (options?: {
		openCurtain?: boolean;
		beforeOpen?: () => void;
		/** Upgrade card: 'inQuad' so the cover only reaches full right at the look switch. */
		coverEasing?: 'outCubic' | 'inQuad';
	}) => {
		const openCurtain = options?.openCurtain ?? true;
		foliageExiting = true;
		const outMs = bonusScreenAnimMs(GG_INTRO_CARD.contentOutMs);
		if (openCurtain && !options?.coverEasing) {
			// VA9 (Nov 19, law): "when I click, it goes out ... it doesn't need to do this fade."
			// The foliage plays its exit while the card text leaves and the bonus board comes
			// straight in. No dark cover in between. The curtain is shut at alpha 0 here, so
			// opening it is instant and invisible.
			options?.beforeOpen?.();
			const boardInMs = bonusScreenAnimMs(FOLIAGE_EXIT_MS);
			await Promise.all([
				overlayTween.set(0, { duration: outMs, easing: ggEaseOutCubic }),
				ctaTween.set(0, { duration: outMs, easing: ggEaseOutCubic }),
				playfieldTween.set(1, { duration: boardInMs, easing: ggEaseOutCubic }),
				waitForTimeout(boardInMs),
			]);
			show = false;
			stateBonusIntro.playfieldAlpha = 1;
			resetBonusIntroPresentation();
			await context.eventEmitter.broadcastAsync({ type: 'blackScreenFadeOut' });
			return;
		}
		await Promise.all([
			overlayTween.set(0, { duration: outMs, easing: ggEaseOutCubic }),
			ctaTween.set(0, { duration: outMs, easing: ggEaseOutCubic }),
		]);
		await context.eventEmitter.broadcastAsync({
			type: 'blackScreenCover',
			alpha: 1,
			durationMs: GG_INTRO_CARD.dimOutMs,
			easing: options?.coverEasing,
		});
		show = false;
		playfieldTween.set(1, { duration: 0 });
		stateBonusIntro.playfieldAlpha = 1;
		resetBonusIntroPresentation();
		if (openCurtain) {
			options?.beforeOpen?.();
			await context.eventEmitter.broadcastAsync({ type: 'blackScreenFadeOut' });
		}
	};

	const resetIntro = async (beforeOpen?: () => void) => {
		if (show) {
			await fadePresentationOut({ beforeOpen });
		} else {
			// Not on screen (buy entry, error reset): just clear, no curtain moves.
			overlayTween.set(0, { duration: 0 });
			ctaTween.set(0, { duration: 0 });
			playfieldTween.set(1, { duration: 0 });
			resetBonusIntroPresentation();
		}
		show = false;
		content = null;
		spinsLabel = '';
		oncomplete = () => {};
		pressReady = false;
		upgrade = null;
	};

	void ensureIntroFredokaFont().then(() => {
		fontReady = true;
	});

	const unsubscribeIntro = context.eventEmitter.subscribe({
		freeSpinIntroShow: (e) => {
			content = bonusIntroContentForTier(e.tier);
			show = true;
		},
		freeSpinIntroHide: async (e) => {
			await resetIntro(e.beforeOpen);
		},
		freeSpinIntroSkip: () => oncomplete(),
		freeSpinIntroUpdate: async (e) => {
			const tier = e.tier ?? stateBonusIntro.tier;
			content = bonusIntroContentForTier(tier);
			spinsLabel = bonusIntroSpinsLabel(e.totalFreeSpins);
			pressReady = false;
			await fadePresentationIn(tier);
			await waitForResolve((resolve) => (oncomplete = resolve));
		},
		bonusUpgradeCardShow: async (e) => {
			// Same card in / press / card out as the bonus intro (GG_INTRO_CARD timings), but the
			// curtain is left shut afterwards: the caller switches the look under it, then opens.
			upgrade = e.content;
			content = bonusIntroContentForTier(e.content.to);
			spinsLabel = e.content.spinsLabel;
			pressReady = false;
			show = true;
			await waitForTimeout(32);
			await fadePresentationIn(e.content.from);
			await waitForResolve((resolve) => (oncomplete = resolve));
			oncomplete = () => {};
			await fadePresentationOut({ openCurtain: false, coverEasing: 'inQuad' });
			show = false;
			content = null;
			spinsLabel = '';
			pressReady = false;
			upgrade = null;
		},
		spinSkipPressToContinue: () => {
			if (show && pressReady) oncomplete();
		},
	});

	onDestroy(unsubscribeIntro);
</script>

{#if show && content}
	{#if fontReady}
		<!-- GG foliage frame, mounted before the texts so it stays behind them. -->
		<!-- GG: the cinematic foliage rig sits at full alpha for the whole card (it is covered and
		     uncovered with the backdrop), so it is not tied to the content fade. -->
		<!-- VA1: the foliage plays its exit (goes out) as the card leaves, under the fade. -->
		<GgFoliage variant="bonusIntro" alpha={1} play={true} exiting={foliageExiting} />
		<MainContainer>
			<Container
				x={layout.x}
				y={layout.y}
				scale={layout.scale}
				alpha={stateBonusIntro.overlayAlpha}
				sortableChildren={true}
			>
				{#if upgrade}
					<Text anchor={0.5} x={0} y={upKickerY} text={upgrade.kicker} style={upKickerStyle} resolution={textRes} />
					<Text
						anchor={{ x: 0, y: 0.5 }}
						x={upLeftX}
						y={upTitleY}
						text={upgrade.fromTitle}
						style={upTitleStyle}
						resolution={textRes}
					/>
					<Container x={upChevX} y={upTitleY}>
						<Graphics draw={drawUpChevron} />
					</Container>
					<Text
						anchor={{ x: 0, y: 0.5 }}
						x={upRightX}
						y={upTitleY}
						text={upgrade.toTitle}
						style={upTitleStyle}
						resolution={textRes}
					/>

					<BonusIntroTierHero
						tier={upgrade.to}
						y={upImageY}
						displaySize={BONUS_UPGRADE_IMAGE_SIZE}
						loadedAssets={context.stateApp.loadedAssets}
						tokens={false}
					/>

					{#if spinsLabel}
						<Text anchor={0.5} x={0} y={upSpinsY} text={spinsLabel} style={upSpinsStyle} resolution={textRes} />
					{/if}
					<Text
						anchor={0.5}
						x={0}
						y={upDescY}
						text={upgrade.description}
						style={upDescStyle}
						resolution={textRes}
					/>
				{:else}
					<Text anchor={0.5} x={0} y={titleY} text={content.title} style={titleStyle} resolution={textRes} />

					<BonusIntroTierHero
						tier={content.tier}
						y={imageY}
						displaySize={introImageSize}
						loadedAssets={context.stateApp.loadedAssets}
					/>

					<Text anchor={0.5} x={0} y={spinsY} text={spinsLabel} style={spinsStyle} resolution={textRes} />
					<Text
						anchor={0.5}
						x={0}
						y={descriptionY}
						text={content.description}
						style={descriptionStyle}
						resolution={textRes}
					/>
				{/if}
			</Container>
		</MainContainer>
	{/if}

	{#if ctaTween.current > 0.02 && pressReady}
		<Container alpha={ctaTween.current}>
			<PressToContinue variant="intro" onpress={() => oncomplete()} />
		</Container>
	{/if}
{/if}
