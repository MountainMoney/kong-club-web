<script lang="ts">
	/**
	 * Nov 27 2026 (Ryan: "Add tree sway"): the artist-style backgrounds are one flat picture each,
	 * so the sway is made in code. The picture is drawn on a grid and the grid points over the
	 * canopy, the side trees, the vines and the left bushes drift a few pixels on slow sine waves.
	 * The ground, the stump (the mascot stands on it) and every picture edge stay still.
	 */
	import * as PIXI from 'pixi.js';
	import { onMount } from 'svelte';

	import { getContext } from '../game/context';
	import type { CoverRect } from '../game/backgroundCover';
	import IntroNode from './IntroNode.svelte';

	type Props = { key: string; cover: CoverRect; alpha?: number; zIndex?: number };
	const props: Props = $props();
	const context = getContext();

	const COLS = 33;
	const ROWS = 19;
	/** Furthest a point moves, in picture pixels (1920 wide). */
	const SWAY_PX = 9;

	const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
	const smooth = (n: number) => {
		const t = clamp01(n);
		return t * t * (3 - 2 * t);
	};

	const texture = $derived(context.stateApp.loadedAssets?.[props.key] as PIXI.Texture | undefined);
	const holder = new PIXI.Container();
	let mesh: PIXI.MeshPlane | null = null;
	let base: Float32Array | null = null;
	/** Per point: how much it sways sideways (trees) and how much it bobs (bushes). */
	let weights: { tree: Float32Array; bush: Float32Array; u: Float32Array } | null = null;

	const build = (tex: PIXI.Texture) => {
		mesh?.destroy();
		mesh = new PIXI.MeshPlane({ texture: tex, verticesX: COLS, verticesY: ROWS });
		const data = mesh.geometry.getBuffer('aPosition').data as Float32Array;
		base = new Float32Array(data);
		const n = COLS * ROWS;
		const tree = new Float32Array(n);
		const bush = new Float32Array(n);
		const us = new Float32Array(n);
		for (let i = 0; i < n; i += 1) {
			const u = base[i * 2] / tex.width;
			const v = base[i * 2 + 1] / tex.height;
			us[i] = u;
			// still at every edge, so the page never shows behind the picture
			const lock = smooth(Math.min(u, 1 - u) / 0.06) * smooth(v / 0.08) * smooth((1 - v) / 0.08);
			const canopy = smooth((0.44 - v) / 0.44);
			const side = smooth((0.2 - Math.min(u, 1 - u)) / 0.2);
			const height = smooth((0.7 - v) / 0.7);
			tree[i] = lock * Math.min(1, canopy * 0.7 + side * height);
			bush[i] = lock * smooth((0.16 - u) / 0.16) * smooth((v - 0.62) / 0.25);
		}
		weights = { tree, bush, u: us };
		holder.removeChildren();
		holder.addChild(mesh);
	};

	$effect(() => {
		if (texture) build(texture);
	});

	$effect(() => {
		const tex = texture;
		if (!tex) return;
		const s = props.cover.width / tex.width;
		holder.scale.set(s, props.cover.height / tex.height);
		holder.position.set(props.cover.x - props.cover.width / 2, props.cover.y - props.cover.height / 2);
		holder.alpha = props.alpha ?? 1;
		holder.zIndex = props.zIndex ?? 0;
	});

	onMount(() => {
		const ticker = context.stateApp.pixiApplication?.ticker ?? PIXI.Ticker.shared;
		let time = 0;
		const tick = (tk: PIXI.Ticker) => {
			if (!mesh || !base || !weights) return;
			time += tk.deltaMS / 1000;
			const buffer = mesh.geometry.getBuffer('aPosition');
			const data = buffer.data as Float32Array;
			const { tree, bush, u } = weights;
			for (let i = 0; i < tree.length; i += 1) {
				const t = tree[i];
				const b = bush[i];
				if (t === 0 && b === 0) continue;
				const phase = u[i] * 5;
				const wave = Math.sin(time * 0.9 + phase) + 0.45 * Math.sin(time * 1.7 + phase * 2.1);
				const rustle = Math.sin(time * 2.3 + phase * 3);
				data[i * 2] = base[i * 2] + SWAY_PX * (t * wave + b * 0.5 * rustle);
				data[i * 2 + 1] = base[i * 2 + 1] + SWAY_PX * 0.3 * (t * Math.cos(time * 0.9 + phase) + b * rustle);
			}
			buffer.update();
		};
		ticker.add(tick);
		return () => {
			ticker.remove(tick);
			mesh?.destroy();
			holder.destroy();
		};
	});
</script>

<IntroNode node={holder} />
