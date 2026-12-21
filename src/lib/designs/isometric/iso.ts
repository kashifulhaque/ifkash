/**
 * 2:1 dimetric projection and the geometry the town is built from.
 * Everything here is pure and runs once at module load.
 *
 * Screen: sx = (x - y) * 32, sy = (x + y) * 16 - z * 32. The viewer looks
 * along (1, 1, 1), so the visible faces of a solid are its top, its +x face
 * (right on screen) and its +y face (left on screen).
 */

export const TILE = 32;

export type Pt = [number, number];

export const proj = (x: number, y: number, z = 0): Pt => [(x - y) * TILE, (x + y) * (TILE / 2) - z * TILE];

/** Formats a number for a path, trimming noise. */
const f = (n: number) => String(Math.round(n * 100) / 100);

export const poly = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';

export type Paint = string;
/** 'lit' and 'dim' are windows; any other value names an `--iso-*` paint. */
export type DecalPaint = 'lit' | 'dim' | Paint;

/** A flat rectangle on a face. On x and y faces u runs along the face and v is height. */
export interface Decal {
	/** Which face: +x, +y or the top. */
	f: 'x' | 'y' | 't';
	/** On the top face u is x and v is y; on side faces v is z. All absolute. */
	u0: number;
	v0: number;
	u1: number;
	v1: number;
	c: DecalPaint;
	/** Optional outline in (u, v) instead of the rectangle, for gears and the like. */
	pts?: Pt[];
}

export interface Grid {
	/** Absolute extent of the area the grid fills. */
	u0: number;
	u1: number;
	v0: number;
	v1: number;
	cols: number;
	rows: number;
	/** Fraction of each pitch that is glass. */
	fill?: number;
	/** Probability a window is lit. */
	lit?: number;
	seed?: number;
}

export interface SolidBase {
	x: number;
	y: number;
	z: number;
	w: number;
	d: number;
	h: number;
	c: Paint;
	/** Windows and other flat details painted on the faces. */
	decals?: Decal[];
	/** Name of a CSS animation to run on this solid. */
	anim?: string;
	/** Skip the cast shadow (thin parts, flat tiles). */
	noShadow?: boolean;
}

export interface Box extends SolidBase {
	k: 'box';
}

/** A gable roof. The ridge runs along `ridge`; `at` is where it sits across the span. */
export interface Roof extends SolidBase {
	k: 'roof';
	ridge: 'x' | 'y';
	at?: number;
}

/** A four-sided pyramid, for tree crowns and flames. */
export interface Pyr extends SolidBase {
	k: 'pyr';
}

export type Solid = Box | Roof | Pyr;

export const box = (x: number, y: number, z: number, w: number, d: number, h: number, c: Paint, o: Partial<SolidBase> = {}): Box => ({
	k: 'box',
	x,
	y,
	z,
	w,
	d,
	h,
	c,
	...o,
});

export const roof = (
	x: number,
	y: number,
	z: number,
	w: number,
	d: number,
	h: number,
	c: Paint,
	ridge: 'x' | 'y',
	o: Partial<SolidBase> & { at?: number } = {},
): Roof => ({ k: 'roof', x, y, z, w, d, h, c, ridge, ...o });

export const pyr = (x: number, y: number, z: number, w: number, d: number, h: number, c: Paint, o: Partial<SolidBase> = {}): Pyr => ({
	k: 'pyr',
	x,
	y,
	z,
	w,
	d,
	h,
	c,
	...o,
});

/** Deterministic hash in [0, 1) so window patterns never change between renders. */
export function hash(a: number, b = 0, c = 0): number {
	let h = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul(c + 0x165667b1, 0x27d4eb2f);
	h ^= h >>> 15;
	h = Math.imul(h, 0x2c1b3c6d);
	h ^= h >>> 12;
	return ((h >>> 0) % 10000) / 10000;
}

/** A grid of windows on one face, some of them dark. */
export function windows(face: 'x' | 'y' | 't', g: Grid): Decal[] {
	const out: Decal[] = [];
	const { cols, rows, fill = 0.55, lit = 0.65, seed = 1 } = g;
	const pu = (g.u1 - g.u0) / cols;
	const pv = (g.v1 - g.v0) / rows;
	for (let r = 0; r < rows; r++) {
		for (let c = 0; c < cols; c++) {
			const cu = g.u0 + (c + 0.5) * pu;
			const cv = g.v0 + (r + 0.5) * pv;
			out.push({
				f: face,
				u0: cu - (pu * fill) / 2,
				u1: cu + (pu * fill) / 2,
				v0: cv - (pv * fill) / 2,
				v1: cv + (pv * fill) / 2,
				c: hash(seed, r, c) < lit ? 'lit' : 'dim',
			});
		}
	}
	return out;
}

/* ── Drawing order inside a building ────────────────────── */

const bounds = (s: Solid) => ({ x0: s.x, x1: s.x + s.w, y0: s.y, y1: s.y + s.d, z0: s.z, z1: s.z + s.h });

/**
 * Two boxes can only hide each other when their screen hexagons overlap.
 * A hexagon's edges run along three directions, so its overlap is tested
 * on three axes: x - y, z - y and x - z. The ranges below are the
 * projections of a box onto those axes.
 */
function screenOverlap(a: ReturnType<typeof bounds>, b: ReturnType<typeof bounds>): boolean {
	const ranges = (p: ReturnType<typeof bounds>): [number, number][] => [
		[p.x0 - p.y1, p.x1 - p.y0],
		[p.z0 - p.y1, p.z1 - p.y0],
		[p.x0 - p.z1, p.x1 - p.z0],
	];
	const ra = ranges(a);
	const rb = ranges(b);
	return ra.every(([lo, hi], i) => lo < rb[i][1] - 1e-9 && rb[i][0] < hi - 1e-9);
}

/** Separating-axis test: a is behind b when some axis plane puts a on the far side. */
const behind = (a: ReturnType<typeof bounds>, b: ReturnType<typeof bounds>) =>
	a.x1 <= b.x0 + 1e-9 || a.y1 <= b.y0 + 1e-9 || a.z1 <= b.z0 + 1e-9;

/** Orders solids back to front: build "a before b" edges, then topologically sort. */
export function sortSolids<T extends Solid>(list: T[]): T[] {
	const bs = list.map(bounds);
	const n = list.length;
	const out: number[][] = Array.from({ length: n }, () => []);
	const indeg = new Array(n).fill(0);
	for (let i = 0; i < n; i++) {
		for (let j = i + 1; j < n; j++) {
			if (!screenOverlap(bs[i], bs[j])) continue;
			const ij = behind(bs[i], bs[j]);
			const ji = behind(bs[j], bs[i]);
			if (ij && !ji) {
				out[i].push(j);
				indeg[j]++;
			} else if (ji && !ij) {
				out[j].push(i);
				indeg[i]++;
			}
		}
	}
	const done = new Array(n).fill(false);
	const order: number[] = [];
	// Kahn's algorithm; the lowest index goes first so authoring order breaks ties.
	// A cycle would stall it, so fall back to the lowest unplaced index.
	while (order.length < n) {
		let pick = -1;
		for (let i = 0; i < n; i++) if (!done[i] && indeg[i] === 0) {
			pick = i;
			break;
		}
		if (pick < 0) pick = done.findIndex((d) => !d);
		done[pick] = true;
		order.push(pick);
		for (const j of out[pick]) indeg[j]--;
	}
	return order.map((i) => list[i]);
}

/* ── Drawable output ────────────────────────────────────── */

/** One painted polygon group: three faces plus decals, all sharing a paint. */
export interface Drawn {
	c: Paint;
	anim?: string;
	/** Face paths: top, right (+x) and left (+y). Empty strings are skipped. */
	t: string;
	r: string;
	l: string;
	/** Extra paths for the second slope of roofs, drawn before the others. */
	back?: { d: string; face: 't' | 'r' | 'l' }[];
	/** Decals grouped by face and paint. */
	decals: { f: 't' | 'r' | 'l'; c: DecalPaint; d: string }[];
}

function decalPath(s: Solid, d: Decal): string {
	const b = bounds(s);
	if (d.pts) {
		const at = d.f === 'x' ? (u: number, v: number) => proj(b.x1, u, v) : d.f === 'y' ? (u: number, v: number) => proj(u, b.y1, v) : (u: number, v: number) => proj(u, v, b.z1);
		return poly(d.pts.map(([u, v]) => at(u, v)));
	}
	if (d.f === 'x') {
		const x = b.x1;
		return poly([proj(x, d.u0, d.v1), proj(x, d.u1, d.v1), proj(x, d.u1, d.v0), proj(x, d.u0, d.v0)]);
	}
	if (d.f === 'y') {
		const y = b.y1;
		return poly([proj(d.u0, y, d.v1), proj(d.u1, y, d.v1), proj(d.u1, y, d.v0), proj(d.u0, y, d.v0)]);
	}
	const z = b.z1;
	return poly([proj(d.u0, d.v0, z), proj(d.u1, d.v0, z), proj(d.u1, d.v1, z), proj(d.u0, d.v1, z)]);
}

function groupDecals(s: Solid): Drawn['decals'] {
	const map = new Map<string, { f: 't' | 'r' | 'l'; c: DecalPaint; d: string }>();
	for (const d of s.decals ?? []) {
		const face = d.f === 'x' ? 'r' : d.f === 'y' ? 'l' : 't';
		const key = face + d.c;
		const g = map.get(key) ?? { f: face, c: d.c, d: '' };
		g.d += decalPath(s, d);
		map.set(key, g);
	}
	return [...map.values()];
}

export function draw(s: Solid): Drawn {
	const { x0, x1, y0, y1, z0, z1 } = bounds(s);
	const out: Drawn = { c: s.c, anim: s.anim, t: '', r: '', l: '', decals: groupDecals(s) };
	if (s.k === 'box') {
		out.t = poly([proj(x0, y0, z1), proj(x1, y0, z1), proj(x1, y1, z1), proj(x0, y1, z1)]);
		out.r = poly([proj(x1, y0, z1), proj(x1, y1, z1), proj(x1, y1, z0), proj(x1, y0, z0)]);
		out.l = poly([proj(x0, y1, z1), proj(x1, y1, z1), proj(x1, y1, z0), proj(x0, y1, z0)]);
	} else if (s.k === 'pyr') {
		const apex = proj((x0 + x1) / 2, (y0 + y1) / 2, z1);
		out.r = poly([proj(x1, y0, z0), proj(x1, y1, z0), apex]);
		out.l = poly([proj(x0, y1, z0), proj(x1, y1, z0), apex]);
	} else {
		// Ridge along x: slopes face -y and +y, the gable shows on +x.
		// Ridge along y: slopes face -x and +x, the gable shows on +y.
		const at = s.at ?? 0.5;
		if (s.ridge === 'x') {
			const ry = y0 + (y1 - y0) * at;
			const a = [x0, ry, z1] as const;
			const b = [x1, ry, z1] as const;
			out.t = poly([proj(x0, y0, z0), proj(x1, y0, z0), proj(...b), proj(...a)]);
			out.l = poly([proj(x0, y1, z0), proj(x1, y1, z0), proj(...b), proj(...a)]);
			out.r = poly([proj(x1, y0, z0), proj(x1, y1, z0), proj(...b)]);
		} else {
			const rx = x0 + (x1 - x0) * at;
			const a = [rx, y0, z1] as const;
			const b = [rx, y1, z1] as const;
			out.t = poly([proj(x0, y0, z0), proj(x0, y1, z0), proj(...b), proj(...a)]);
			out.r = poly([proj(x1, y0, z0), proj(x1, y1, z0), proj(...b), proj(...a)]);
			out.l = poly([proj(x0, y1, z0), proj(x1, y1, z0), proj(...b)]);
		}
	}
	return out;
}

/* ── Shadows and hit areas ──────────────────────────────── */

/** How far a shadow falls along (-x, +y) per unit of height. */
const SHADOW = 0.28;

function hull(points: Pt[]): Pt[] {
	const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
	const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
	const lower: Pt[] = [];
	for (const q of p) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
		lower.push(q);
	}
	const upper: Pt[] = [];
	for (const q of [...p].reverse()) {
		while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
		upper.push(q);
	}
	return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Union of cast shadows as one path. Points are clamped into [minX..maxX, minY..maxY]. */
export function shadowPath(solids: Solid[], clamp: { x0: number; x1: number; y0: number; y1: number }): string {
	let d = '';
	for (const s of solids) {
		if (s.noShadow || s.h < 0.5) continue;
		const { x0, x1, y0, y1, z1 } = bounds(s);
		const k = z1 * SHADOW;
		const cl = (x: number, y: number): Pt => proj(Math.min(clamp.x1, Math.max(clamp.x0, x)), Math.min(clamp.y1, Math.max(clamp.y0, y)));
		const pts: Pt[] = [];
		for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
			pts.push(cl(x, y), cl(x - k, y + k));
		}
		d += poly(hull(pts));
	}
	return d;
}

/** Convex outline of every point a building covers; the click and hover area. */
export function hitPath(solids: Solid[], footprint: { x0: number; x1: number; y0: number; y1: number }): string {
	const pts: Pt[] = [];
	for (const [x, y] of [[footprint.x0, footprint.y0], [footprint.x1, footprint.y0], [footprint.x1, footprint.y1], [footprint.x0, footprint.y1]]) pts.push(proj(x, y, 0));
	for (const s of solids) {
		const { x0, x1, y0, y1, z1 } = bounds(s);
		for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) pts.push(proj(x, y, z1));
	}
	return poly(hull(pts));
}

/** Top edge of the projected solids, for cropping a standalone picture. */
export function topOf(solids: Solid[]): number {
	let top = Infinity;
	for (const s of solids) {
		const { x0, y0, z1 } = bounds(s);
		top = Math.min(top, proj(x0, y0, z1)[1]);
	}
	return top;
}
