<script lang="ts">
	/**
	 * VA7 (Nov 17): "add some leaves in the background that just fly behind the board very
	 * slowly ... to give a more foresty feel." A handful of cartoon leaves (outlined like the
	 * rest of the jungle art) drift down and across, swaying and turning. They sit in the
	 * background layer, so the board, mascot and UI are always in front. Low count on purpose.
	 */
	import { onMount } from 'svelte';
	import { Container, Graphics } from 'pixi-svelte';

	import { getContext } from '../game/context';

	const context = getContext();
	const canvas = $derived(context.stateLayoutDerived.canvasSizes());

	const COUNT = 7;
	const PALETTE = [
		{ fill: 0x6fbf3a, vein: 0x3e7d1c },
		{ fill: 0x8fd14f, vein: 0x4f8f24 },
		{ fill: 0x4fa83a, vein: 0x2c6a1c },
		{ fill: 0xc9c24a, vein: 0x857c1e },
	];

	type Leaf = {
		/** 0..1 across the canvas, wraps. */
		u: number;
		/** 0..1 down the canvas, wraps. */
		v: number;
		/** Canvas heights per second. Very slow: 18-30 s to cross the screen. */
		fall: number;
		drift: number;
		swayAmp: number;
		swayHz: number;
		phase: number;
		spin: number;
		size: number;
		tone: number;
	};

	const seeded = (i: number, salt: number) => {
		const x = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
		return x - Math.floor(x);
	};

	const makeLeaf = (i: number): Leaf => ({
		u: seeded(i, 1),
		v: seeded(i, 2),
		fall: 1 / (18 + seeded(i, 3) * 12),
		drift: (0.4 + seeded(i, 4) * 0.5) / 30,
		swayAmp: 0.012 + seeded(i, 5) * 0.02,
		swayHz: 0.12 + seeded(i, 6) * 0.12,
		phase: seeded(i, 7) * Math.PI * 2,
		spin: (seeded(i, 8) - 0.5) * 0.9,
		size: 0.75 + seeded(i, 9) * 0.6,
		tone: i % PALETTE.length,
	});

	let leaves = $state(Array.from({ length: COUNT }, (_, i) => makeLeaf(i)));
	let time = $state(0);

	onMount(() => {
		let raf = 0;
		let last = performance.now();
		const tick = (now: number) => {
			const dt = Math.min(0.1, (now - last) / 1000);
			last = now;
			time += dt;
			leaves = leaves.map((leaf) => {
				let v = leaf.v + leaf.fall * dt;
				let u = leaf.u + leaf.drift * dt;
				if (v > 1.08) v -= 1.16;
				if (u > 1.08) u -= 1.16;
				return { ...leaf, u, v };
			});
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	});

	const drawLeaf = (tone: number) => (g: import('pixi.js').Graphics) => {
		const { fill, vein } = PALETTE[tone]!;
		g.clear();
		// Pointed oval leaf, 60 x 30 at size 1, outlined like the jungle art.
		g.moveTo(-30, 0);
		g.bezierCurveTo(-14, -20, 14, -18, 30, 0);
		g.bezierCurveTo(14, 18, -14, 20, -30, 0);
		g.closePath();
		g.fill({ color: fill });
		g.stroke({ color: 0x1d3a12, width: 3.5 });
		g.moveTo(-26, 0);
		g.quadraticCurveTo(0, -3, 26, 0);
		g.stroke({ color: vein, width: 2.5 });
		// Stem.
		g.moveTo(-30, 0);
		g.lineTo(-40, 4);
		g.stroke({ color: 0x1d3a12, width: 3 });
	};

	const draws = PALETTE.map((_, i) => drawLeaf(i));
</script>

<Container zIndex={-0.5} eventMode="none">
	{#each leaves as leaf, i (i)}
		{@const scale = leaf.size * Math.min(canvas.width, canvas.height) / 900}
		{@const sway = Math.sin(time * leaf.swayHz * Math.PI * 2 + leaf.phase)}
		<Graphics
			draw={draws[leaf.tone]}
			x={(leaf.u + sway * leaf.swayAmp) * canvas.width}
			y={leaf.v * canvas.height}
			rotation={leaf.phase + time * leaf.spin + sway * 0.5}
			scale={{ x: scale * (0.55 + 0.45 * Math.abs(Math.cos(time * leaf.spin * 1.7 + leaf.phase))), y: scale }}
			alpha={0.9}
		/>
	{/each}
</Container>
