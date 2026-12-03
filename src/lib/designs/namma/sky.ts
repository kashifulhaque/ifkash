/**
 * Sky state for the Namma design (Namma Bengaluru): sun and moon position, a
 * smooth palette keyed on the sun's altitude, and a stylised city schedule
 * (Metro hours, rush hour, Vidhana Soudha lighting). Everything is Bengaluru,
 * Asia/Kolkata. The maths is exported as pure functions; the stores at the
 * bottom are the only part that touches the browser.
 */
import { derived, readable, writable, type Readable } from 'svelte/store';

export type Phase =
	| 'night'
	| 'dawn'
	| 'sunrise'
	| 'morning'
	| 'noon'
	| 'afternoon'
	| 'golden'
	| 'dusk'
	| 'evening';

export interface SkyPalette {
	skyTop: string;
	skyMid: string;
	skyHorizon: string;
	water: string;
	haze: string;
	silhouette: string;
	ink: string;
	accent: string;
	glow: string;
}

export interface CityState {
	/** Namma Metro runs about 05:00 to 23:00. */
	metro: boolean;
	/** Weekday 08:30-10:30 and 17:30-20:30. */
	rush: boolean;
	/** Vidhana Soudha illuminated: Sunday evenings 18:30-21:00 (stylised). */
	lit: boolean;
}

export interface SkyState {
	live: boolean;
	/** Minutes after local midnight (IST), 0..1440. */
	minutes: number;
	timeText: string;
	dateText: string;
	sunAlt: number;
	sunAz: number;
	phase: Phase;
	phaseLabel: string;
	daylight: number;
	palette: SkyPalette;
	moon: { fraction: number; lit: number; name: string; alt: number };
	sunriseText: string;
	sunsetText: string;
	city: CityState;
}

export interface Weather {
	code: number;
	label: string;
	tempC: number;
	rain: boolean;
	cloudy: boolean;
}

/** Bengaluru: latitude, longitude and the Asia/Kolkata offset (UTC+5:30) in minutes. */
export const BLR = { lat: 12.97, lon: 77.59, offset: 330 } as const;

const RAD = Math.PI / 180;
const DAY_MS = 86_400_000;
const SYNODIC = 29.530588853;
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const J2000 = Date.UTC(2000, 0, 1, 12);

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// ---------------------------------------------------------------- pure maths

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smoothstep = (a: number, b: number, v: number) => {
	const t = clamp((v - a) / (b - a));
	return t * t * (3 - 2 * t);
};

const norm360 = (d: number) => ((d % 360) + 360) % 360;
const pad = (n: number) => String(n).padStart(2, '0');

/** Equatorial coordinates (radians) of the sun for an instant. */
function sunEquatorial(ms: number) {
	const d = (ms - J2000) / DAY_MS;
	const L = norm360(280.46 + 0.9856474 * d);
	const g = norm360(357.528 + 0.9856003 * d) * RAD;
	const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
	const eps = (23.439 - 0.0000004 * d) * RAD;
	return {
		lambda,
		ra: Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)),
		dec: Math.asin(Math.sin(eps) * Math.sin(lambda)),
		eps,
	};
}

/** Horizontal coordinates in degrees; azimuth runs clockwise from north. */
function toHorizontal(ms: number, lat: number, lon: number, ra: number, dec: number) {
	const d = (ms - J2000) / DAY_MS;
	const lst = norm360(280.46061837 + 360.98564736629 * d + lon) * RAD;
	const H = lst - ra;
	const phi = lat * RAD;
	const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H);
	const alt = Math.asin(clamp(sinAlt, -1, 1));
	const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
	return { alt: alt / RAD, az: norm360(az / RAD + 180) };
}

/** Sun altitude and azimuth in degrees for an instant and place. */
export function sunPosition(ms: number, lat: number, lon: number) {
	const s = sunEquatorial(ms);
	return toHorizontal(ms, lat, lon, s.ra, s.dec);
}

/** Moon cycle position, lit fraction and name. */
export function moonPhase(ms: number) {
	const days = (ms - NEW_MOON) / DAY_MS;
	const fraction = (((days / SYNODIC) % 1) + 1) % 1;
	const lit = (1 - Math.cos(2 * Math.PI * fraction)) / 2;
	const names = [
		'New moon',
		'Waxing crescent',
		'First quarter',
		'Waxing gibbous',
		'Full moon',
		'Waning gibbous',
		'Last quarter',
		'Waning crescent',
	];
	return { fraction, lit, name: names[Math.round(fraction * 8) % 8] };
}

/** Rough moon altitude: the moon sits `fraction` of a circle east of the sun along the ecliptic. */
export function moonAltitude(ms: number, lat: number, lon: number): number {
	const s = sunEquatorial(ms);
	const lam = s.lambda + moonPhase(ms).fraction * 2 * Math.PI;
	const ra = Math.atan2(Math.cos(s.eps) * Math.sin(lam), Math.cos(lam));
	const dec = Math.asin(Math.sin(s.eps) * Math.sin(lam));
	return toHorizontal(ms, lat, lon, ra, dec).alt;
}

/** The local calendar date for an instant at a fixed offset. */
export function localParts(ms: number, offset: number) {
	const t = new Date(ms + offset * 60_000);
	return {
		y: t.getUTCFullYear(),
		m: t.getUTCMonth(),
		d: t.getUTCDate(),
		wd: t.getUTCDay(),
		minutes: t.getUTCHours() * 60 + t.getUTCMinutes() + t.getUTCSeconds() / 60,
	};
}

export function clockText(minutes: number): string {
	const m = Math.floor(((minutes % 1440) + 1440) % 1440);
	return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

const riseCache = new Map<string, { rise: number | null; set: number | null }>();

/** Sunrise and sunset in IST minutes for a local date (altitude crosses -0.833 degrees). */
export function sunTimes(y: number, m: number, d: number) {
	const key = `${y}-${m}-${d}`;
	const hit = riseCache.get(key);
	if (hit) return hit;
	const midnight = Date.UTC(y, m, d) - BLR.offset * 60_000;
	let rise: number | null = null;
	let set: number | null = null;
	let prev = sunPosition(midnight, BLR.lat, BLR.lon).alt;
	for (let i = 1; i <= 1440; i++) {
		const alt = sunPosition(midnight + i * 60_000, BLR.lat, BLR.lon).alt;
		if (prev < -0.833 && alt >= -0.833 && rise === null) rise = i;
		if (prev >= -0.833 && alt < -0.833) set = i;
		prev = alt;
	}
	if (riseCache.size > 20) riseCache.clear();
	const out = { rise, set };
	riseCache.set(key, out);
	return out;
}

/** What the city is doing at an IST clock reading on a weekday (0 = Sunday). */
export function cityAt(minutes: number, weekday: number): CityState {
	const m = ((minutes % 1440) + 1440) % 1440;
	const weekdayDay = weekday >= 1 && weekday <= 5;
	return {
		metro: m >= 5 * 60 && m < 23 * 60,
		rush: weekdayDay && ((m >= 8.5 * 60 && m < 10.5 * 60) || (m >= 17.5 * 60 && m < 20.5 * 60)),
		lit: weekday === 0 && m >= 18.5 * 60 && m < 21 * 60,
	};
}

// ------------------------------------------------------------------- palette

type Rgb = [number, number, number];
const hexToRgb = (h: string): Rgb => {
	const n = parseInt(h.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbToHex = (c: Rgb) =>
	'#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mix = (a: string, b: string, t: number) => {
	const x = hexToRgb(a);
	const y = hexToRgb(b);
	return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
};

// Keyed by sun altitude in degrees, lowest first.
const STOPS: Array<[number, SkyPalette]> = [
	[
		-18,
		{
			skyTop: '#050b1c', skyMid: '#0a1530', skyHorizon: '#14214a', water: '#09132a',
			haze: '#1a2750', silhouette: '#060a16', ink: '#f1eee4', accent: '#f4c46a', glow: '#ffd48a',
		},
	],
	[
		-8,
		{
			skyTop: '#0d1a3d', skyMid: '#26397a', skyHorizon: '#5a5a98', water: '#142347',
			haze: '#3a4580', silhouette: '#0c1226', ink: '#f1eee4', accent: '#f4b860', glow: '#ffc980',
		},
	],
	[
		-2,
		{
			skyTop: '#2c3a80', skyMid: '#8a5f90', skyHorizon: '#f08a5d', water: '#3a3f72',
			haze: '#c07a80', silhouette: '#241f3c', ink: '#fff6e6', accent: '#ffb457', glow: '#ffa860',
		},
	],
	[
		3,
		{
			skyTop: '#4a6aa8', skyMid: '#f0a77a', skyHorizon: '#ffcf8a', water: '#5f7fa8',
			haze: '#f2c196', silhouette: '#3a4666', ink: '#2a2230', accent: '#e8832f', glow: '#ffc067',
		},
	],
	[
		10,
		{
			skyTop: '#5489cf', skyMid: '#a9c8e6', skyHorizon: '#ffe0ae', water: '#4c86ad',
			haze: '#cfdbe4', silhouette: '#4a627f', ink: '#16222f', accent: '#d9822b', glow: '#ffe0a0',
		},
	],
	[
		30,
		{
			skyTop: '#3a82d6', skyMid: '#78b4ea', skyHorizon: '#cfe6f5', water: '#2f7fae',
			haze: '#d4e6f2', silhouette: '#52708c', ink: '#12202e', accent: '#d9822b', glow: '#fff3c8',
		},
	],
	[
		65,
		{
			skyTop: '#2a76d0', skyMid: '#5fa6e6', skyHorizon: '#bfe0f5', water: '#2578a8',
			haze: '#cfe4f2', silhouette: '#56748f', ink: '#12202e', accent: '#d9822b', glow: '#fff8dc',
		},
	],
];

/** Palette for a sun altitude, blended smoothly between keyed stops. */
export function paletteFor(alt: number): SkyPalette {
	if (alt <= STOPS[0][0]) return STOPS[0][1];
	const last = STOPS[STOPS.length - 1];
	if (alt >= last[0]) return last[1];
	let i = 0;
	while (alt > STOPS[i + 1][0]) i++;
	const [a0, p0] = STOPS[i];
	const [a1, p1] = STOPS[i + 1];
	const t = smoothstep(0, 1, (alt - a0) / (a1 - a0));
	const out = {} as SkyPalette;
	for (const k of Object.keys(p0) as Array<keyof SkyPalette>) out[k] = mix(p0[k], p1[k], t);
	return out;
}

export function daylightFor(alt: number): number {
	return smoothstep(-6, 12, alt);
}

const LABELS: Record<Phase, string> = {
	night: 'Night',
	dawn: 'Dawn',
	sunrise: 'Sunrise',
	morning: 'Morning',
	noon: 'Midday',
	afternoon: 'Afternoon',
	golden: 'Golden hour',
	dusk: 'Dusk',
	evening: 'Evening',
};

export function phaseFor(alt: number, az: number): Phase {
	const am = az < 180;
	if (alt < -12) return 'night';
	if (alt < -0.8) return am ? 'dawn' : alt > -6 ? 'dusk' : 'evening';
	if (am) return alt < 6 ? 'sunrise' : alt < 45 ? 'morning' : 'noon';
	return alt > 45 ? 'noon' : alt > 12 ? 'afternoon' : 'golden';
}

/** Full sky state at an IST clock reading on the local date of `nowMs` (live when `scrub` is null). */
export function computeSky(nowMs: number, scrub: number | null): SkyState {
	const here = localParts(nowMs, BLR.offset);
	const minutes = scrub ?? here.minutes;
	const ms = Date.UTC(here.y, here.m, here.d) - BLR.offset * 60_000 + minutes * 60_000;
	const sun = sunPosition(ms, BLR.lat, BLR.lon);
	const phase = phaseFor(sun.alt, sun.az);
	const times = sunTimes(here.y, here.m, here.d);
	return {
		live: scrub === null,
		minutes,
		timeText: clockText(minutes),
		dateText: `${WEEKDAYS[here.wd]} ${here.d} ${MONTHS[here.m]}`,
		sunAlt: sun.alt,
		sunAz: sun.az,
		phase,
		phaseLabel: LABELS[phase],
		daylight: daylightFor(sun.alt),
		palette: paletteFor(sun.alt),
		moon: { ...moonPhase(ms), alt: moonAltitude(ms, BLR.lat, BLR.lon) },
		sunriseText: times.rise === null ? '--:--' : clockText(times.rise),
		sunsetText: times.set === null ? '--:--' : clockText(times.set),
		city: cityAt(minutes, here.wd),
	};
}

// -------------------------------------------------------------------- stores

const browser = typeof window !== 'undefined';

const scrubStore = writable<number | null>(null);

const tick = readable(Date.now(), (set) => {
	set(Date.now());
	const id = setInterval(() => set(Date.now()), 20_000);
	return () => clearInterval(id);
});

export const sky: Readable<SkyState> = browser
	? derived([scrubStore, tick], ([$scrub, $now]) => computeSky($now, $scrub))
	: readable(computeSky(Date.now(), 720));

export function scrubTo(minutes: number): void {
	scrubStore.set(clamp(minutes, 0, 1440));
}

export function goLive(): void {
	scrubStore.set(null);
}

// ------------------------------------------------------------------- weather

const WEATHER_KEY = 'ifkash-namma-weather-blr';
const WEATHER_TTL = 30 * 60_000;

export function weatherLabel(code: number): string {
	if (code === 0) return 'Clear';
	if (code === 1) return 'Mostly clear';
	if (code === 2) return 'Partly cloudy';
	if (code === 3) return 'Overcast';
	if (code === 45 || code === 48) return 'Hazy';
	if (code >= 51 && code <= 57) return 'Drizzle';
	if (code >= 61 && code <= 67) return 'Rain';
	if (code >= 80 && code <= 82) return 'Showers';
	if (code >= 95) return 'Thundery showers';
	return 'Cloudy';
}

export function toWeather(code: number, tempC: number): Weather {
	const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 99);
	return {
		code,
		label: weatherLabel(code),
		tempC: Math.round(tempC),
		rain,
		cloudy: rain || code === 2 || code === 3 || code === 45 || code === 48,
	};
}

export const weather: Readable<Weather | null> = readable<Weather | null>(null, (set) => {
	if (!browser) return;
	let dead = false;
	try {
		const raw = sessionStorage.getItem(WEATHER_KEY);
		if (raw) {
			const c = JSON.parse(raw) as { t: number; w: Weather };
			if (Date.now() - c.t < WEATHER_TTL) {
				set(c.w);
				return;
			}
		}
	} catch {
		/* ignore a bad cache */
	}
	fetch(
		'https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.59&current=temperature_2m,weather_code',
	)
		.then((r) => (r.ok ? r.json() : Promise.reject(new Error('weather'))))
		.then((j) => {
			const cur = j?.current;
			if (dead || typeof cur?.weather_code !== 'number') return;
			const w = toWeather(cur.weather_code, Number(cur.temperature_2m));
			set(w);
			try {
				sessionStorage.setItem(WEATHER_KEY, JSON.stringify({ t: Date.now(), w }));
			} catch {
				/* ignore */
			}
		})
		.catch(() => {});
	return () => {
		dead = true;
	};
});
