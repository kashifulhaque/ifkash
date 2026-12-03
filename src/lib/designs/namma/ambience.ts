/**
 * Namma ambience switches. `water` toggles the rippling lake and is remembered.
 * `sound` toggles a procedural WebAudio bed (lake lapping, rain, night crickets,
 * morning koel and other birds, faint rush-hour traffic). It starts off on every
 * visit so audio never autoplays, and the audio context is closed as soon as
 * sound is off or nothing is listening. `honk()` is the auto-rickshaw horn.
 */
import { derived, readable, writable, type Readable, type Unsubscriber } from 'svelte/store';
import { sky, weather, type Phase, type Weather } from './sky';

const browser = typeof window !== 'undefined';
const WATER_KEY = 'ifkash-namma-water';

function loadWater(): boolean {
	if (!browser) return true;
	try {
		return localStorage.getItem(WATER_KEY) !== '0';
	} catch {
		return true;
	}
}

const waterBase = writable<boolean>(loadWater());

export const water = {
	subscribe: waterBase.subscribe,
	set(v: boolean) {
		waterBase.set(v);
		if (!browser) return;
		try {
			localStorage.setItem(WATER_KEY, v ? '1' : '0');
		} catch {
			/* storage unavailable */
		}
	},
	update(fn: (v: boolean) => boolean) {
		let cur = true;
		waterBase.subscribe((v) => (cur = v))();
		water.set(fn(cur));
	},
};

// --------------------------------------------------------------------- sound

interface Mix {
	on: boolean;
	phase: Phase;
	daylight: number;
	rain: boolean;
	rush: boolean;
}

interface Engine {
	apply(mix: Mix): void;
	honk(): void;
	stop(): void;
}

function noiseBuffer(ctx: AudioContext, brown: boolean): AudioBuffer {
	const len = ctx.sampleRate * 3;
	const buf = ctx.createBuffer(1, len, ctx.sampleRate);
	const data = buf.getChannelData(0);
	let last = 0;
	for (let i = 0; i < len; i++) {
		const white = Math.random() * 2 - 1;
		if (brown) {
			last = (last + 0.02 * white) / 1.02;
			data[i] = last * 3.5;
		} else data[i] = white;
	}
	return buf;
}

function createEngine(): Engine | null {
	const Ctor: typeof AudioContext | undefined =
		window.AudioContext ??
		(window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
	if (!Ctor) return null;
	const ctx = new Ctor();
	const master = ctx.createGain();
	master.gain.value = 0;
	master.connect(ctx.destination);
	const stoppers: Array<() => void> = [];

	const loop = (buf: AudioBuffer) => {
		const src = ctx.createBufferSource();
		src.buffer = buf;
		src.loop = true;
		src.start();
		stoppers.push(() => src.stop());
		return src;
	};
	const lfo = (hz: number, depth: number, target: AudioParam) => {
		const o = ctx.createOscillator();
		const g = ctx.createGain();
		o.frequency.value = hz;
		g.gain.value = depth;
		o.connect(g).connect(target);
		o.start();
		stoppers.push(() => o.stop());
	};

	// Lapping water: brown noise, low-passed, with a slow swell.
	const lap = ctx.createGain();
	lap.gain.value = 0.07;
	const lapFilter = ctx.createBiquadFilter();
	lapFilter.type = 'lowpass';
	lapFilter.frequency.value = 520;
	loop(noiseBuffer(ctx, true)).connect(lapFilter).connect(lap).connect(master);
	lfo(0.12, 0.04, lap.gain);
	lfo(0.07, 160, lapFilter.frequency);

	// Rain: high-passed white noise.
	const rain = ctx.createGain();
	rain.gain.value = 0;
	const rainFilter = ctx.createBiquadFilter();
	rainFilter.type = 'highpass';
	rainFilter.frequency.value = 1800;
	loop(noiseBuffer(ctx, false)).connect(rainFilter).connect(rain).connect(master);

	// Night insects: a pulsed, band-passed tone.
	const bugs = ctx.createGain();
	bugs.gain.value = 0;
	const pulse = ctx.createGain();
	pulse.gain.value = 0.5;
	const bugFilter = ctx.createBiquadFilter();
	bugFilter.type = 'bandpass';
	bugFilter.frequency.value = 4300;
	bugFilter.Q.value = 8;
	const bug = ctx.createOscillator();
	bug.type = 'sawtooth';
	bug.frequency.value = 4300;
	bug.connect(bugFilter).connect(pulse).connect(bugs).connect(master);
	bug.start();
	stoppers.push(() => bug.stop());
	lfo(38, 0.5, pulse.gain);
	lfo(0.3, 0.3, bugs.gain);

	let birdsOn = false;

	// Distant traffic: low band-passed brown noise, only during rush hour.
	const traffic = ctx.createGain();
	traffic.gain.value = 0;
	const trafficFilter = ctx.createBiquadFilter();
	trafficFilter.type = 'bandpass';
	trafficFilter.frequency.value = 210;
	trafficFilter.Q.value = 0.8;
	loop(noiseBuffer(ctx, true)).connect(trafficFilter).connect(traffic).connect(master);
	lfo(0.09, 0.006, traffic.gain);

	// Morning birds: short random chirps, and now and then an Asian koel.
	const koel = () => {
		const t0 = ctx.currentTime + 0.05;
		const notes = 4 + Math.floor(Math.random() * 4);
		let t = t0;
		for (let i = 0; i < notes; i++) {
			const f = 640 + i * 55 + Math.random() * 20;
			const len = Math.max(0.17, 0.42 - i * 0.045);
			const o = ctx.createOscillator();
			const g = ctx.createGain();
			o.type = 'sine';
			o.frequency.setValueAtTime(f, t);
			o.frequency.exponentialRampToValueAtTime(f * 1.75, t + len * 0.8);
			g.gain.setValueAtTime(0, t);
			g.gain.linearRampToValueAtTime(0.03, t + 0.04);
			g.gain.exponentialRampToValueAtTime(0.0005, t + len);
			o.connect(g).connect(master);
			o.start(t);
			o.stop(t + len + 0.05);
			t += len + 0.05;
		}
	};
	let koelTimer: ReturnType<typeof setTimeout> | undefined;
	const scheduleKoel = () => {
		koelTimer = setTimeout(() => {
			if (!birdsOn) return;
			koel();
			scheduleKoel();
		}, 6000 + Math.random() * 9000);
	};
	let birdTimer: ReturnType<typeof setTimeout> | undefined;
	const chirp = () => {
		const t = ctx.currentTime;
		const o = ctx.createOscillator();
		const g = ctx.createGain();
		const base = 2200 + Math.random() * 1800;
		o.frequency.setValueAtTime(base, t);
		o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * 0.5), t + 0.12);
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(0.018, t + 0.02);
		g.gain.exponentialRampToValueAtTime(0.0005, t + 0.16);
		o.connect(g).connect(master);
		o.start(t);
		o.stop(t + 0.2);
	};
	const scheduleBird = () => {
		birdTimer = setTimeout(() => {
			if (!birdsOn) return;
			const n = 1 + Math.floor(Math.random() * 3);
			for (let i = 0; i < n; i++) setTimeout(chirp, i * 170);
			scheduleBird();
		}, 1500 + Math.random() * 4500);
	};

	const to = (p: AudioParam, v: number) => p.setTargetAtTime(v, ctx.currentTime, 1.5);
	let last: Mix | null = null;

	return {
		apply(mix) {
			last = mix;
			if (ctx.state === 'suspended') void ctx.resume();
			to(master.gain, mix.on ? 0.9 : 0);
			to(rain.gain, mix.rain ? 0.09 : 0);
			to(lap.gain, mix.rain ? 0.05 : 0.07);
			to(traffic.gain, mix.rush ? 0.05 : 0);
			const night = 1 - mix.daylight;
			to(bugs.gain, 0.012 * night * night);
			const morning = mix.phase === 'dawn' || mix.phase === 'sunrise' || mix.phase === 'morning';
			if (morning && !mix.rain && !birdsOn) {
				birdsOn = true;
				scheduleBird();
				koelTimer = setTimeout(() => {
					if (!birdsOn) return;
					koel();
					scheduleKoel();
				}, 1500);
			} else if ((!morning || mix.rain) && birdsOn) {
				birdsOn = false;
				clearTimeout(birdTimer);
				clearTimeout(koelTimer);
			}
		},
		honk() {
			if (ctx.state === 'suspended') void ctx.resume();
			// Two squeaky "pe-pe" pulses, like a rubber-bulb auto horn.
			for (const dt of [0, 0.19]) {
				const t = ctx.currentTime + dt;
				const o = ctx.createOscillator();
				const f = ctx.createBiquadFilter();
				const g = ctx.createGain();
				o.type = 'square';
				o.frequency.setValueAtTime(430, t);
				o.frequency.linearRampToValueAtTime(520, t + 0.12);
				f.type = 'lowpass';
				f.frequency.value = 1800;
				g.gain.setValueAtTime(0, t);
				g.gain.linearRampToValueAtTime(0.09, t + 0.015);
				g.gain.setValueAtTime(0.09, t + 0.1);
				g.gain.linearRampToValueAtTime(0, t + 0.14);
				o.connect(f).connect(g).connect(master);
				o.start(t);
				o.stop(t + 0.16);
			}
		},
		stop() {
			birdsOn = false;
			clearTimeout(birdTimer);
			clearTimeout(koelTimer);
			void last;
			for (const s of stoppers) {
				try {
					s();
				} catch {
					/* already stopped */
				}
			}
			void ctx.close().catch(() => {});
		},
	};
}

const soundBase = writable<boolean>(false);
let liveEngine: Engine | null = null;

/** The auto-rickshaw horn. A no-op unless sound is on. */
export function honk(): void {
	liveEngine?.honk();
}

/** Runs the audio engine while anything is subscribed to `sound` and it is on. */
const driver: Readable<null> = readable(null, () => {
	let engine: Engine | null = null;
	const mix = derived(
		[soundBase, sky, weather],
		([$on, $sky, $w]: [boolean, { phase: Phase; daylight: number; city: { rush: boolean } }, Weather | null]) =>
			({ on: $on, phase: $sky.phase, daylight: $sky.daylight, rain: !!$w?.rain, rush: $sky.city.rush }) as Mix,
	);
	const unsub: Unsubscriber = mix.subscribe((m) => {
		if (!browser) return;
		if (m.on) {
			engine ??= createEngine();
			liveEngine = engine;
			engine?.apply(m);
		} else if (engine) {
			engine.stop();
			engine = null;
			liveEngine = null;
		}
	});
	return () => {
		unsub();
		engine?.stop();
		engine = null;
		liveEngine = null;
	};
});

export const sound = {
	subscribe(run: (v: boolean) => void, invalidate?: () => void): Unsubscriber {
		const a = soundBase.subscribe(run, invalidate);
		const b = driver.subscribe(() => {});
		return () => {
			a();
			b();
		};
	},
	set: (v: boolean) => soundBase.set(v),
	update: (fn: (v: boolean) => boolean) => soundBase.update(fn),
};
