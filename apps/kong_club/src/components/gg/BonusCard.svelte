<script lang="ts">
	import { Texture } from 'pixi.js';
	import { BaseSprite, Container, Graphics, Rectangle, Sprite, Text, getContextApp } from 'pixi-svelte';

	import {
		BONUS_BUY,
		BONUS_BUY_COLOR,
		UI_FONT_FAMILY,
		type BonusCardCut,
	} from '../../game/ggUi/constants';
	import { type BonusOffer, type CardCut } from '../../game/ggUi/offers';
	import { darken } from '../../game/ggUi/dim';
	import { createPress } from '../../game/ggUi/press.svelte';
	import {
		alphaGradient,
		roundRectBand,
		verticalGradient,
		type RoundRect,
	} from '../../game/ggUi/shapes';
	import AnteSlider from './AnteSlider.svelte';

	const {
		x,
		y,
		offer,
		cut,
		tier,
		body = '',
		price,
		label,
		kind,
		active = false,
		dimmed = false,
		onpress,
		onslide,
	}: {
		x: number;
		y: number;
		offer: BonusOffer;
		cut: CardCut;
		tier: number;
		body?: string;
		price: string;
		label: string;
		kind: BonusOffer['kind'] | 'confirm';
		active?: boolean;
		dimmed?: boolean;
		onpress?: () => void;
		onslide?: (level: number) => void;
	} = $props();
	/** A press that started on the card face (VA14 whole-card tap). */
	let faceDown = false;

	// VA14 (Nov 27 2026, Ryan: "all these need to be the green highlights"): was gold 0xf2c544.
	const GOLD_OUTLINE = 0xa8da52;
	const GOLD_OUTLINE_WIDTH = 3;

	const contextApp = getContextApp();
	// VA10: the AI art only counts once its texture is in. Until then the card shows the old
	// jungle backdrop and sprite, so a slow link never opens on blank cards.
	const baked = $derived(
		!!offer.artBaked && !!contextApp.stateApp.loadedAssets?.[offer.backdrop[cut]],
	);
	const backdropKey = $derived(
		baked || !offer.fallbackBackdrop ? offer.backdrop[cut] : offer.fallbackBackdrop[cut],
	);

	const B = BONUS_BUY;
	const C = BONUS_BUY_COLOR;
	const L: BonusCardCut = $derived(B.card[cut]);

	const face = verticalGradient(C.card.top, C.card.bottom);
	const border = alphaGradient(C.border, C.borderAlpha);
	const wash = alphaGradient(C.accent, B.button.activate.alpha);
	const washBorder = alphaGradient(C.accent, B.button.activate.alpha.border);

	// A stencil cannot fade, so the art's fade-out is a strip of alpha stretched over it.
	const fadeOut = (from: number) => {
		const canvas = document.createElement('canvas');
		canvas.width = 1;
		canvas.height = B.fadeStrip;
		const context = canvas.getContext('2d')!;
		const gradient = context.createLinearGradient(0, 0, 0, B.fadeStrip);
		gradient.addColorStop(from, 'rgba(255,255,255,1)');
		gradient.addColorStop(1, 'rgba(255,255,255,0)');
		context.fillStyle = gradient;
		context.fillRect(0, 0, 1, B.fadeStrip);
		return Texture.from(canvas);
	};
	const artFade = $derived(L.art.fade && fadeOut(L.art.fade.from));

	const plates = $derived<RoundRect[]>([
		{ x: 0, y: 0, width: L.width, height: L.height, radius: L.radius },
		...(L.strip
			? [{ x: 0, y: L.strip.y, width: L.width, height: L.strip.height, radius: L.radius }]
			: []),
	]);

	const spotOf = (spot: NonNullable<BonusOffer['artSpot']>[CardCut]) => ({
		x: L.art.x + (spot?.dx ?? 0),
		y: L.art.y + (spot?.dy ?? 0),
		scale: B.artScale * (spot?.scale ?? 1),
	});
	const art = $derived(spotOf(offer.artSpot?.[cut]));
	const prop = $derived(offer.prop?.spot[cut] && spotOf(offer.prop.spot[cut]));

	const press = createPress();
	// A running activation stays pushed in.
	const sink = $derived(active ? B.button.sink : 0);
	const button = $derived<RoundRect>({
		x: L.button.x,
		y: L.button.y - (kind === 'buy' ? B.button.buy.lift : 0) + sink,
		width: L.button.width,
		height: L.button.height,
		radius: B.button[kind].radius,
	});

	const centre = $derived({ x: button.x + button.width / 2, y: button.y + button.height / 2 });
	const boltCount = $derived(offer.slider ? offer.slider.levels : B.pips.count);
	const boltLit = $derived(offer.slider ? offer.slider.level : tier);
	const boltRow = $derived(boltCount * B.pips.pitch);
	const boltX = $derived(
		offer.slider && L.slider
			? L.slider.x + (L.slider.width - boltRow) / 2
			: L.pips.x + ((B.pips.count - boltCount) * B.pips.pitch) / 2,
	);
	const boltY = $derived(
		offer.slider && L.slider ? L.slider.y + B.slider.height + 16 : L.pips.y,
	);

	const text = (size: number, fill: number, extra: Record<string, unknown> = {}) => ({
		fontFamily: UI_FONT_FAMILY,
		fontSize: size,
		fontWeight: '600' as const,
		fill,
		align: 'center' as const,
		lineHeight: size,
		...extra,
	});
</script>

<Container {x} {y} tint={darken(dimmed ? B.dimBrightness : 1)}>
	<Graphics
		draw={(graphics) => {
			for (const plate of plates) {
				graphics
					.roundRect(
						plate.x - B.outline,
						plate.y - B.outline,
						plate.width + B.outline * 2,
						plate.height + B.outline * 2 + L.lip,
						plate.radius + B.outline,
					)
					.fill(C.outline);
				roundRectBand(graphics, plate, B.edge, 'below').fill(C.edge);
				graphics.roundRect(plate.x, plate.y, plate.width, plate.height, plate.radius).fill(face);
			}
		}}
	/>

	<!-- The backdrop and art stay inside the border: the exported backdrops carry a lighter edge of their own. -->
	<Container>
		<Graphics
			isMask
			draw={(graphics) =>
				graphics
					.roundRect(
						L.border,
						L.border,
						L.width - L.border * 2,
						L.height - L.border * 2,
						L.radius - L.border,
					)
					.fill(0xffffff)}
		/>
		{#if baked}
			<!-- Nov 21 AI art: 2x textures, the confirm cut is a 320x170 picture over the top of the card. -->
			<Sprite
				key={backdropKey}
				width={L.width}
				height={cut === 'confirm' ? 170 : L.height}
			/>
		{:else}
			<Sprite key={backdropKey} />
		{/if}
		<Container visible={!baked}>
			{#if artFade}
				<BaseSprite isMask texture={artFade} width={L.width} height={L.art.fade!.height} />
			{/if}
			{#if prop}
				<Sprite
					key={offer.prop!.key}
					x={prop.x}
					y={prop.y}
					anchor={0.5}
					scale={{ x: prop.scale, y: prop.scale }}
				/>
			{/if}
			<Sprite
				key={offer.art}
				x={art.x}
				y={art.y}
				anchor={0.5}
				scale={{ x: art.scale, y: art.scale }}
			/>
		</Container>
	</Container>

	<!-- VA14 (Nov 27 2026, Ryan: "I should be able to select each of these by just clicking on
	     them"): the whole card is a tap target, same action as its button. The slider, the pips
	     and the button are drawn after it, so they keep their own presses. -->
	{#if kind !== 'confirm'}
		<Rectangle
			x={0}
			y={0}
			width={L.width}
			height={L.strip ? L.strip.y + L.strip.height : L.height}
			backgroundColor={0x000000}
			backgroundAlpha={0.001}
			eventMode="static"
			cursor="pointer"
			onpointerdown={() => (faceDown = true)}
			onpointerup={() => {
				if (faceDown) onpress?.();
				faceDown = false;
			}}
			onpointerupoutside={() => (faceDown = false)}
		/>
	{/if}

	<Graphics
		draw={(graphics) => {
			plates.forEach((plate, index) => {
				// VA10 (Nov 21): the AI art face gets only a thin gold outline (no wood frame).
				const gold = baked && index === 0;
				const width = gold ? GOLD_OUTLINE_WIDTH : L.border;
				graphics
					.roundRect(
						plate.x + width / 2,
						plate.y + width / 2,
						plate.width - width,
						plate.height - width,
						plate.radius - width / 2,
					)
					.stroke(gold ? { width, color: GOLD_OUTLINE } : { width, fill: border });
			});
		}}
	/>

	{#if offer.lettering}
		<Sprite
			key={offer.lettering}
			x={L.title.x}
			y={L.title.y}
			anchor={0.5}
			scale={{ x: B.artScale * L.title.lettering, y: B.artScale * L.title.lettering }}
		/>
	{:else}
		<!-- Figma breaks every title before its last word. -->
		<Text
			text={offer.title.toUpperCase().replace(/ (?=\S+$)/, '\n')}
			x={L.title.x}
			y={L.title.y}
			anchor={0.5}
			style={text(L.title.size, C.title, {
				fontWeight: '700',
				dropShadow: {
					color: C.title,
					alpha: B.titleShadow.alpha,
					distance: B.titleShadow.distance,
					angle: Math.PI / 2,
					blur: 0,
				},
			})}
		/>
	{/if}

	{#if offer.slider && L.slider}
		<!-- The tier in play: its price multiple and "1 in N" bonus odds. -->
		<Text
			text={offer.slider.caption}
			x={L.slider.x + L.slider.width / 2}
			y={L.slider.y - 14}
			anchor={0.5}
			style={text(20, C.label)}
		/>
		<AnteSlider
			x={L.slider.x}
			y={L.slider.y}
			width={L.slider.width}
			level={offer.slider.level}
			levels={offer.slider.levels}
			onslide={(next) => onslide?.(next)}
		/>
	{:else if L.label && offer.volatility}
		<Text
			text={offer.volatility}
			x={L.title.x}
			y={L.label.y}
			anchor={0.5}
			style={text(L.label.size, C.label)}
		/>
	{/if}

	{#each Array.from({ length: boltCount }, (__, index) => index) as index (index)}
		<Container
			x={boltX + index * B.pips.pitch}
			y={boltY}
			eventMode={offer.slider && onslide ? 'static' : 'none'}
			cursor={offer.slider && onslide ? 'pointer' : undefined}
			onpointerdown={() => offer.slider && onslide?.(index + 1)}
		>
			<Rectangle
				x={-B.pips.slack}
				y={-B.pips.slack}
				width={B.pips.pitch + B.pips.slack}
				height={B.pips.height + B.pips.slack * 2}
				backgroundColor={0x000000}
				backgroundAlpha={0.001}
			/>
			<Sprite
				key="ggUiIconBolt"
				width={B.pips.width}
				height={B.pips.height}
				tint={darken(index < boltLit ? 1 : B.pips.dimBrightness)}
			/>
		</Container>
	{/each}

	{#if L.body}
		<Text
			text={body.toUpperCase()}
			x={L.width / 2}
			y={L.body.y}
			anchor={{ x: 0.5, y: 0 }}
			style={text(L.body.size, C.label, {
				lineHeight: L.body.lineHeight,
				wordWrap: true,
				wordWrapWidth: L.body.width,
			})}
		/>
	{/if}
	<Text text={price} x={L.price.x} y={L.price.y} anchor={0.5} style={text(L.price.size, C.text)} />

	<Container
		eventMode="static"
		cursor="pointer"
		x={centre.x}
		y={centre.y}
		pivot={centre}
		scale={{ x: press.scale, y: press.scale }}
		tint={darken(active ? B.button.activeBrightness : 1)}
		onpointerdown={press.down}
		onpointerup={() => {
			press.disarm();
			press.up();
			onpress?.();
		}}
		onpointerupoutside={(event) => {
			if (press.releasedInside(event)) onpress?.();
		}}
		onpointerout={press.up}
	>
		<Graphics
			draw={(graphics) => {
				if (kind === 'buy') {
					const { lip } = B.button.buy;
					roundRectBand(graphics, button, lip.far - sink, 'below').fill({
						color: C.accent,
						alpha: lip.alpha,
					});
					roundRectBand(graphics, button, lip.near, 'below').fill({
						color: C.accent,
						alpha: lip.alpha,
					});
					graphics
						.roundRect(button.x, button.y, button.width, button.height, button.radius)
						.fill(C.accent);
				} else if (kind === 'activate') {
					const { border, lip, lipAlpha } = B.button.activate;
					roundRectBand(graphics, button, lip - sink, 'below').fill({
						color: C.ink,
						alpha: lipAlpha,
					});
					graphics
						.roundRect(
							button.x + border / 2,
							button.y + border / 2,
							button.width - border,
							button.height - border,
							button.radius - border / 2,
						)
						.fill(wash)
						.stroke({ width: border, fill: washBorder });
				} else {
					graphics
						.roundRect(button.x, button.y, button.width, button.height, button.radius)
						.fill(C.text);
				}
			}}
		/>
		<Text
			text={label}
			x={button.x + button.width / 2}
			y={button.y + button.height / 2}
			anchor={0.5}
			style={text(L.button.size, kind === 'activate' ? C.accent : C.ink)}
		/>
	</Container>
</Container>
