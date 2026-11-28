<script lang="ts" module>
	export type EmitterEventMysteryRoll = { type: 'mysteryRollPlay'; tier: 1 | 2 | 3 };
</script>

<script lang="ts">
	/**
	 * VA7 (Nov 17, law): "the mystery bonus should bait ... it should show the roll and it
	 * shouldn't just put me in a bonus." Ryan picked a slot-style name roll: a plaque pops in,
	 * the three bonus names roll past on a drum, slow down (the bonus before the landing one
	 * crawls by as the tease), land with a bounce and a pulse, then the bonus intro plays.
	 * Tap / Space hurries it to the landing.
	 */
	import { onMount } from 'svelte';
	import { CanvasSizeRectangle, MainContainer } from 'components-layout';
	import { Container, Graphics, Text } from 'pixi-svelte';
	import { OnHotkey } from 'components-shared';

	import { getContext } from '../game/context';
	import { zIndexes } from '../game/constants';
	import { ensureIntroFredokaFont } from '../game/introFont';
	import { getPixiTextResolution } from '../game/pixiTextCrisp';

	const context = getContext();
	const main = $derived(context.stateLayoutDerived.mainLayout());

	const NAMES = [
		{ text: 'SEE NO EVIL', fill: 0x8be36b, stroke: 0x1d4a12 },
		{ text: 'HEAR NO EVIL', fill: 0x7fd3ff, stroke: 0x12324a },
		{ text: 'SPEAK NO EVIL', fill: 0xffc93c, stroke: 0x5a1a08 },
	] as const;
	/** Rows the drum travels before it lands (whole cycles plus the landing offset). */
	const CYCLES = 4;
	const POP_MS = 260;
	const ROLL_MS = 3000;
	const LAND_HOLD_MS = 1100;
	const FADE_MS = 260;
	const ROW = 92;
	const PLAQUE_W = 640;
	const PLAQUE_H = 360;

	let show = $state(false);
	let fontReady = $state(false);
	/** Drum position in rows (fractional). The row nearest 0 offset is centred. */
	let pos = $state(0);
	let alpha = $state(0);
	let popScale = $state(0.6);
	let landPulse = $state(0);
	let landed = $state(false);
	let hurry: (() => void) | null = null;
	let raf = 0;

	const textRes = getPixiTextResolution();

	onMount(() => {
		void ensureIntroFredokaFont().then(() => (fontReady = true));
		return () => cancelAnimationFrame(raf);
	});

	/** Fast start, long crawl at the end (quintic ease-out) with a small overshoot settle. */
	const rollEase = (t: number) => {
		const out = 1 - (1 - t) ** 5;
		const settle = t > 0.92 ? Math.sin(((t - 0.92) / 0.08) * Math.PI) * 0.06 : 0;
		return out + settle / (CYCLES * NAMES.length);
	};

	const animate = (ms: number, step: (t: number) => void) =>
		new Promise<void>((resolve) => {
			const start = performance.now();
			let done = false;
			const finish = () => {
				if (done) return;
				done = true;
				cancelAnimationFrame(raf);
				step(1);
				hurry = null;
				resolve();
			};
			hurry = finish;
			const tick = () => {
				const t = Math.min(1, (performance.now() - start) / ms);
				step(t);
				if (t >= 1) finish();
				else raf = requestAnimationFrame(tick);
			};
			raf = requestAnimationFrame(tick);
		});

	const wait = (ms: number) => animate(ms, () => {});

	const play = async (tier: 1 | 2 | 3) => {
		const landIndex = tier - 1;
		const total = CYCLES * NAMES.length + landIndex;
		pos = 0;
		landed = false;
		landPulse = 0;
		show = true;
		await animate(POP_MS, (t) => {
			alpha = t;
			popScale = 0.6 + 0.4 * (1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
		});
		let lastRow = 0;
		await animate(ROLL_MS, (t) => {
			pos = total * rollEase(t);
			const row = Math.floor(pos);
			if (row > lastRow) {
				lastRow = row;
				context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_mystery_tick', forcePlay: true });
			}
		});
		pos = total;
		landed = true;
		context.eventEmitter.broadcast({ type: 'soundOnce', name: 'sfx_mystery_land' });
		await animate(LAND_HOLD_MS, (t) => (landPulse = Math.sin(Math.min(1, t * 2.5) * Math.PI)));
		await animate(FADE_MS, (t) => (alpha = 1 - t));
		show = false;
	};

	/** Rows within reach of the window, with their drum offset (-1.5 .. 1.5 rows). */
	const visibleRows = $derived.by(() => {
		const base = Math.floor(pos);
		const rows: Array<{ key: number; offset: number; name: (typeof NAMES)[number] }> = [];
		for (let i = base - 2; i <= base + 2; i += 1) {
			const offset = i - pos;
			if (Math.abs(offset) > 1.6) continue;
			rows.push({ key: i, offset, name: NAMES[((i % 3) + 3) % 3]! });
		}
		return rows;
	});

	context.eventEmitter.subscribeOnMount({
		mysteryRollPlay: (event) => play(event.tier),
	});
</script>

{#if show}
	<Container zIndex={zIndexes.blackScreen + 5} alpha={alpha}>
		<CanvasSizeRectangle
			eventMode="static"
			cursor="pointer"
			backgroundColor={0x000000}
			backgroundAlpha={0.6}
			onpointertap={() => hurry?.()}
		/>
		<MainContainer>
			<Container
				x={main.width / 2}
				y={main.height * 0.46}
				scale={popScale * (1 + landPulse * 0.04)}
				eventMode="none"
			>
				<Graphics
					draw={(g) => {
						g.clear();
						g.roundRect(-PLAQUE_W / 2 + 6, -PLAQUE_H / 2 + 10, PLAQUE_W, PLAQUE_H, 28);
						g.fill({ color: 0x000000, alpha: 0.45 });
						g.roundRect(-PLAQUE_W / 2, -PLAQUE_H / 2, PLAQUE_W, PLAQUE_H, 28);
						g.fill({ color: 0x3b2413 });
						g.stroke({ color: 0xe0a640, width: 8 });
						g.roundRect(-PLAQUE_W / 2 + 26, -ROW * 0.62, PLAQUE_W - 52, ROW * 1.24, 16);
						g.fill({ color: 0x140b05 });
						g.stroke({ color: landed ? 0xffe27a : 0x8a5a24, width: 4 + landPulse * 4 });
					}}
				/>
				<Text
					text="MYSTERY BONUS"
					anchor={0.5}
					y={-PLAQUE_H / 2 + 42}
					resolution={textRes}
					style={{
						fontFamily: fontReady ? 'Fredoka' : 'Arial',
						fontSize: 40,
						fontWeight: '900',
						fill: 0xffe9b0,
						stroke: { color: 0x2a1408, width: 8 },
						letterSpacing: 3,
					}}
				/>
				{#each visibleRows as row (row.key)}
					{@const near = Math.max(0, 1 - Math.abs(row.offset))}
					<Text
						text={row.name.text}
						anchor={0.5}
						y={Math.sin(row.offset * (Math.PI / 3.4)) * ROW}
						scale={{ x: 1, y: Math.max(0.25, Math.cos(row.offset * (Math.PI / 3.4))) }}
						alpha={0.06 + 0.94 * near * near}
						resolution={textRes}
						style={{
							fontFamily: fontReady ? 'Fredoka' : 'Arial',
							fontSize: 58,
							fontWeight: '900',
							fill: row.name.fill,
							stroke: { color: row.name.stroke, width: 10 },
							letterSpacing: 2,
						}}
					/>
				{/each}
				<Text
					text={landed ? 'GET READY!' : ''}
					anchor={0.5}
					y={PLAQUE_H / 2 - 38}
					alpha={landed ? 1 : 0}
					resolution={textRes}
					style={{
						fontFamily: fontReady ? 'Fredoka' : 'Arial',
						fontSize: 30,
						fontWeight: '800',
						fill: 0xffffff,
						stroke: { color: 0x2a1408, width: 6 },
					}}
				/>
			</Container>
		</MainContainer>
	</Container>
	<OnHotkey hotkey="Space" onpress={() => hurry?.()} />
{/if}
