<script lang="ts" module>
	export type ProgressBarSpark = {
		x: number;
		y: number;
		vx: number;
		vy: number;
		r: number;
		life: number;
		maxLife: number;
		color: number;
		bright: boolean;
	};

	/** Live bar view — Mechanics writes, this presenter reads (can remount during tease). */
	export const stateProgressBar = $state({
		zIndex: 90,
		barX: 0,
		barY: 0,
		trackX: 0,
		trackY: 0,
		trackW: 0,
		trackH: 0,
		barW: 0,
		barH: 0,
		fillVisual: 0,
		dumpRed: false,
		armed: false,
		/** Rainbow fill — Speak No Evil only. */
		scatterRainbow: false,
		/** Slow gold hue wash — SUMMIT / peak_spin (not dump). */
		goldWash: false,
		modeLabel: '',
		sparks: [] as ProgressBarSpark[],
		barPhase: 0,
		/** Slow hue wash for the Speak No Evil fill (0–1). */
		rainbowPhase: 0,
		boardW: 0,
		punchScale: 1,
		punchFlash: 0,
	});
</script>

<script lang="ts">
	import { Texture } from 'pixi.js';
	import { Container, Graphics, Rectangle, Sprite } from 'pixi-svelte';

	import BoardContainer from './BoardContainer.svelte';

	const view = stateProgressBar;
	const fillTint = $derived(view.dumpRed ? 0xff2a2a : view.armed ? 0xffe066 : 0xffffff);

	const RAINBOW_TEX_W = 256;
	let rainbowCanvas: HTMLCanvasElement | null = null;
	let rainbowCtx: CanvasRenderingContext2D | null = null;
	let rainbowTexture: Texture | null = null;
	let lastRainbowPaint = -1;
	let lastWashKind: 'rainbow' | 'gold' | null = null;

	const ensureRainbowTexture = () => {
		if (rainbowTexture) return rainbowTexture;
		if (typeof document === 'undefined') return null;
		rainbowCanvas = document.createElement('canvas');
		rainbowCanvas.width = RAINBOW_TEX_W;
		rainbowCanvas.height = 2;
		rainbowCtx = rainbowCanvas.getContext('2d');
		if (!rainbowCtx) return null;
		rainbowTexture = Texture.from(rainbowCanvas);
		return rainbowTexture;
	};

	const paintHueWash = (phase: number, kind: 'rainbow' | 'gold') => {
		const ctx = rainbowCtx;
		const tex = rainbowTexture;
		if (!ctx || !tex) return;
		if (kind === lastWashKind && Math.abs(phase - lastRainbowPaint) < 0.00035) return;
		lastRainbowPaint = phase;
		lastWashKind = kind;
		const grad = ctx.createLinearGradient(0, 0, RAINBOW_TEX_W, 0);
		const stops = 12;
		for (let i = 0; i <= stops; i += 1) {
			const t = i / stops;
			const wave = (((t + phase) % 1) + 1) % 1;
			if (kind === 'gold') {
				const hue = 34 + Math.sin(wave * Math.PI * 2) * 12;
				const sat = 82 + Math.sin(wave * Math.PI * 2 + 0.7) * 8;
				const light = 50 + Math.sin(wave * Math.PI * 2 + 1.4) * 12;
				grad.addColorStop(t, `hsl(${hue} ${sat}% ${light}%)`);
			} else {
				grad.addColorStop(t, `hsl(${wave * 360} 90% 56%)`);
			}
		}
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, RAINBOW_TEX_W, 2);
		tex.source.update();
	};

	const drawHueWashFill = $derived.by(() => {
		const barW = view.barW;
		const barH = view.barH;
		const ox = -view.trackX;
		const oy = -view.trackY;
		const phase = view.rainbowPhase;
		const dump = view.dumpRed;
		const kind: 'rainbow' | 'gold' | null = view.scatterRainbow
			? 'rainbow'
			: view.goldWash
				? 'gold'
				: null;
		return (g: import('pixi.js').Graphics) => {
			g.clear();
			if (barW <= 0 || barH <= 0 || dump || !kind) return;
			const tex = ensureRainbowTexture();
			if (!tex) return;
			paintHueWash(phase, kind);
			g.rect(ox, oy, barW, barH);
			g.fill({ texture: tex, textureSpace: 'local' });
		};
	});

	/**
	 * VA1 (Nov 17): Trifecta bar is a clean metal fill, gold while it slides up and red if it
	 * misses, with one soft light sweep (no sparks / "bubbling"). Drawn as solid bands, top to
	 * bottom (light to deep), so it reads as polished metal at any bar height.
	 */
	const GOLD_BANDS = [0xfff1b0, 0xffdb5c, 0xffc62e, 0xf0a818, 0xc98400] as const;
	const RED_BANDS = [0xff9a8c, 0xff5440, 0xf0301e, 0xc81c10, 0x8a0c06] as const;

	const drawMetalFill = $derived.by(() => {
		const w = view.trackW * view.fillVisual;
		const h = view.trackH;
		const red = view.dumpRed;
		const phase = view.barPhase;
		return (g: import('pixi.js').Graphics) => {
			g.clear();
			if (w <= 0 || h <= 0) return;
			const bands = red ? RED_BANDS : GOLD_BANDS;
			const bandH = h / bands.length;
			bands.forEach((color, i) => {
				g.rect(0, i * bandH, w, bandH + 0.5);
				g.fill({ color });
			});
			// Top gloss line.
			g.rect(0, h * 0.12, w, Math.max(1, h * 0.14));
			g.fill({ color: 0xffffff, alpha: red ? 0.18 : 0.32 });
			if (red) return;
			// One soft light sweep travelling along the gold, every barPhase cycle (1.8 s).
			const band = Math.max(h * 1.6, 18);
			const x = -band + (w + band * 2) * phase;
			for (let i = 0; i < 6; i += 1) {
				const t = i / 5;
				const bw = band * (1 - t * 0.8);
				const bx = Math.max(0, x - bw / 2);
				const right = Math.min(w, x + bw / 2);
				if (right <= bx) continue;
				g.rect(bx, 0, right - bx, h);
				g.fill({ color: 0xffffff, alpha: 0.06 });
			}
		};
	});

</script>

<BoardContainer zIndex={view.zIndex}>
	<Container x={view.barX} y={view.barY} zIndex={0} sortableChildren={true}>
		<Sprite
			key="progress_bar"
			width={view.barW}
			height={view.barH}
			zIndex={0}
		/>
		{@const fillW = view.trackW * view.fillVisual}
		<Container
			x={view.trackX + view.trackW / 2}
			y={view.trackY + view.trackH / 2}
			scale={view.punchScale}
			zIndex={2}
		>
			<Container
				x={-view.trackW / 2}
				y={-view.trackH / 2}
				alpha={view.fillVisual > 0.001 ? 1 : 0}
				sortableChildren={true}
			>
				<Rectangle
					isMask
					x={0}
					y={0}
					width={Math.max(fillW, 0)}
					height={view.trackH}
				/>
				{#if view.scatterRainbow && !view.dumpRed}
					<Graphics draw={drawHueWashFill} />
				{:else if view.goldWash || view.dumpRed}
					<Graphics draw={drawMetalFill} />
				{:else}
					<Sprite
						key="progress_bar_fill"
						x={-view.trackX}
						y={-view.trackY}
						width={view.barW}
						height={view.barH}
						tint={fillTint}
					/>
				{/if}
				{#if view.punchFlash > 0.02}
					<Rectangle
						x={0}
						y={0}
						width={Math.max(fillW, 0)}
						height={view.trackH}
						backgroundColor={0xfff3a0}
						backgroundAlpha={view.punchFlash * 0.55}
						zIndex={2}
					/>
				{/if}
				<!-- VA1: no sparks on the bar ("the bubbling looks like AI"). -->
			</Container>
		</Container>
	</Container>

	<!-- Mode-name HUD hidden (Wave 1). -->
</BoardContainer>
