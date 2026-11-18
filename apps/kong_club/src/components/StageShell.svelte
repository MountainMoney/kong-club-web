<script lang="ts">
	/**
	 * Fixed-stage shell: blurred jungle fill + the game in an iframe at a fixed design size,
	 * scaled to fit. See `game/stageShell.ts`.
	 */
	import { onMount } from 'svelte';

	import jungleBg from '../assets/sprites/background/jungle_bg.png';
	import jungleSky from '../assets/sprites/background/jungle_bg_layer1.png';
	import { fitStage, stageFrameUrl } from '../game/stageShell';

	let frame: HTMLIFrameElement | undefined = $state();
	let src = $state('');
	let fit = $state(fitStage(1920, 1080));

	const inner = () => {
		try {
			return frame?.contentWindow ?? null;
		} catch {
			return null;
		}
	};

	const layout = () => {
		const width = window.visualViewport?.width ?? window.innerWidth;
		const height = window.visualViewport?.height ?? window.innerHeight;
		fit = fitStage(window.innerWidth || width, window.innerHeight || height);
		document.documentElement.dataset.orientation = fit.portrait ? 'portrait' : 'landscape';
	};

	const focusGame = () => {
		try {
			inner()?.focus();
		} catch {
			/* cross-origin never happens here (same page), but stay safe */
		}
	};

	onMount(() => {
		// The outer page never loads the game, so its copy of the Trifecta loader goes at once;
		// the iframe shows its own loader.
		document.getElementById('trifecta-site-loader')?.remove();

		layout();
		src = stageFrameUrl();

		// Keyboard play (Space etc.) keeps working when focus lands on the shell.
		const onKey = (e: KeyboardEvent) => {
			const win = inner();
			if (!win || (e.target !== document.body && e.target !== document.documentElement)) return;
			try {
				win.focus();
				win.document.dispatchEvent(
					new (win as Window & typeof globalThis).KeyboardEvent(e.type, {
						key: e.key,
						code: e.code,
						repeat: e.repeat,
						bubbles: true,
						cancelable: true,
					}),
				);
				e.preventDefault();
			} catch {
				/* ignore */
			}
		};

		// Re-fit when the device pixel ratio changes (browser zoom, moving to another monitor).
		let density: MediaQueryList | null = null;
		const watchDensity = () => {
			density?.removeEventListener('change', onDensity);
			density = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`) ?? null;
			density?.addEventListener('change', onDensity);
		};
		const onDensity = () => {
			layout();
			watchDensity();
		};
		watchDensity();

		window.addEventListener('resize', layout);
		window.visualViewport?.addEventListener('resize', layout);
		window.addEventListener('keydown', onKey);
		window.addEventListener('keyup', onKey);
		return () => {
			window.removeEventListener('resize', layout);
			window.visualViewport?.removeEventListener('resize', layout);
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('keyup', onKey);
			density?.removeEventListener('change', onDensity);
		};
	});
</script>

<div
	class="kc-letterbox"
	aria-hidden="true"
	style={`background-image:url('${jungleBg}'),url('${jungleSky}')`}
	onpointerdown={focusGame}
></div>

{#if src}
	<iframe
		bind:this={frame}
		class="kc-stage"
		title="Kong Club"
		{src}
		scrolling="no"
		allow="autoplay; fullscreen"
		style={`width:${fit.width}px;height:${fit.height}px;transform:translate(${fit.x}px,${fit.y}px) scale(${fit.scale})`}
		onload={focusGame}
	></iframe>
{/if}

<style>
	.kc-letterbox {
		position: fixed;
		inset: -48px;
		background-color: #8eb8d8;
		background-position: center;
		background-size: cover;
		background-repeat: no-repeat;
		filter: blur(22px) brightness(0.6) saturate(1.1);
	}

	.kc-stage {
		position: fixed;
		left: 0;
		top: 0;
		border: 0;
		display: block;
		transform-origin: 0 0;
		background: #000;
		box-shadow: 0 0 48px #000a;
	}
</style>
