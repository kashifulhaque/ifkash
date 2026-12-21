/**
 * The eight buildings, as data. Each is authored in local plot coordinates
 * (x runs right-down, y left-down, z up, one unit = one tile) so the same
 * geometry renders in the town and on its own. Order and overlap are worked
 * out once, here, when the module loads.
 */
import {
	box,
	draw,
	hitPath,
	pyr,
	roof,
	shadowPath,
	sortSolids,
	topOf,
	windows,
	type Decal,
	type Drawn,
	type Pt,
	type Solid,
	type Box,
} from './iso';

export type BuildingId = 'work' | 'projects' | 'rl' | 'tools' | 'education' | 'blog' | 'game' | 'roadmap';

/** Top of the plinth. Everything stands on this. */
export const P = 0.125;

export interface Built {
	id: BuildingId;
	/** Plot footprint in tiles. */
	w: number;
	d: number;
	plinth: Drawn;
	/** Cast shadows as one path. */
	shadow: string;
	/** Solids from back to front. */
	solids: Drawn[];
	/** Convex hover and click area. */
	hit: string;
	/** Highest screen y of the building, relative to the plot origin. */
	top: number;
}

/* ── Small helpers ──────────────────────────────────────── */

/** Windows on both visible faces of a box, in a regular grid with margins. */
function wall(b: Box, cx: number, cy: number, rows: number, o: { m?: number; mb?: number; mt?: number; lit?: number; seed?: number; fill?: number } = {}): Box {
	const { m = 0.2, mb = 0.25, mt = 0.25, lit = 0.62, seed = 1, fill = 0.55 } = o;
	const v0 = b.z + mb;
	const v1 = b.z + b.h - mt;
	b.decals = [
		...(b.decals ?? []),
		...(cx ? windows('x', { u0: b.y + m, u1: b.y + b.d - m, v0, v1, cols: cx, rows, lit, seed, fill }) : []),
		...(cy ? windows('y', { u0: b.x + m, u1: b.x + b.w - m, v0, v1, cols: cy, rows, lit, seed: seed + 7, fill }) : []),
	];
	return b;
}

const rect = (f: Decal['f'], u0: number, v0: number, u1: number, v1: number, c: string): Decal => ({ f, u0, v0, u1, v1, c });

/** Faceted tree: a trunk and two stacked pyramids. */
function tree(x: number, y: number, z: number, k = 1): Solid[] {
	return [
		box(x - 0.06 * k, y - 0.06 * k, z, 0.12 * k, 0.12 * k, 0.3 * k, 'ink'),
		pyr(x - 0.32 * k, y - 0.32 * k, z + 0.3 * k, 0.64 * k, 0.64 * k, 0.6 * k, 'leaf'),
		pyr(x - 0.22 * k, y - 0.22 * k, z + 0.62 * k, 0.44 * k, 0.44 * k, 0.5 * k, 'leaf'),
	];
}

/** Lamp post. Its head and the light pool on the ground glow after hours. */
function lamp(x: number, y: number, z: number): Solid[] {
	return [
		box(x - 0.6, y - 0.6, z, 1.2, 1.2, 0.01, 'lamp', { anim: 'pool', noShadow: true }),
		box(x - 0.03, y - 0.03, z, 0.06, 0.06, 0.75, 'ink', { noShadow: true }),
		box(x - 0.07, y - 0.07, z + 0.75, 0.14, 0.14, 0.12, 'lamp', { noShadow: true }),
	];
}

function bench(x: number, y: number, z: number): Solid[] {
	return [
		box(x, y, z, 0.07, 0.2, 0.14, 'ink', { noShadow: true }),
		box(x + 0.6, y, z, 0.07, 0.2, 0.14, 'ink', { noShadow: true }),
		box(x - 0.03, y - 0.02, z + 0.14, 0.73, 0.24, 0.06, 'gold', { noShadow: true }),
	];
}

/** A pole with a pennant that faces +x. */
function flag(x: number, y: number, z: number, h: number, c: string): Solid[] {
	return [box(x, y, z, 0.05, 0.05, h, 'ink', { noShadow: true }), box(x, y + 0.05, z + h - 0.26, 0.03, 0.3, 0.2, c, { noShadow: true })];
}

/** Gear outline for a face decal: `teeth` teeth around (cu, cv). */
function gear(cu: number, cv: number, r: number, teeth: number): Pt[] {
	const pts: Pt[] = [];
	for (let i = 0; i < teeth * 4; i++) {
		const a = (i / (teeth * 4)) * Math.PI * 2;
		const out = i % 4 === 1 || i % 4 === 2;
		const rr = out ? r : r * 0.78;
		pts.push([cu + Math.cos(a) * rr, cv + Math.sin(a) * rr]);
	}
	return pts;
}

/* ── Work: three office towers ──────────────────────────── */

function work(): Solid[] {
	const z = P;
	const s: Solid[] = [];
	s.push(...lamp(4.85, 0.35, 0), ...tree(0.3, 4.55, z, 0.9));
	const podium = box(0.5, 0.5, z, 4.25, 4.25, 0.5, 'ink');
	podium.decals = [
		...windows('x', { u0: 0.7, u1: 2.05, v0: z + 0.14, v1: z + 0.4, cols: 3, rows: 1, lit: 0.9, seed: 3 }),
		...windows('x', { u0: 3.45, u1: 4.55, v0: z + 0.14, v1: z + 0.4, cols: 2, rows: 1, lit: 0.9, seed: 4 }),
		rect('x', 2.3, z, 3.1, z + 0.4, 'cream'),
		...windows('y', { u0: 0.7, u1: 4.55, v0: z + 0.14, v1: z + 0.4, cols: 7, rows: 1, lit: 0.8, seed: 5 }),
	];
	s.push(podium, box(4.75, 2.2, z + 0.4, 0.25, 1.0, 0.06, 'coral', { noShadow: true }));

	const base = z + 0.5;
	const t1 = wall(box(1.0, 1.0, base, 1.75, 1.75, 4.0, 'slate'), 4, 4, 8, { seed: 11 });
	const t2 = wall(box(3.0, 1.5, base, 1.5, 1.5, 3.0, 'slate'), 3, 3, 6, { seed: 23 });
	const t3 = wall(box(1.25, 3.25, base, 2.25, 1.25, 2.25, 'slate'), 3, 4, 4, { seed: 35 });
	s.push(t1, t2, t3);
	for (const t of [t1, t2, t3]) {
		const top = t.z + t.h;
		s.push(box(t.x, t.y, top, t.w, t.d, 0.2, 'ink'), box(t.x + 0.25, t.y + 0.25, top + 0.2, 0.55, 0.45, 0.28, 'ink'));
	}
	s.push(box(1.9, 1.2, base + 4.2, 0.06, 0.06, 0.75, 'coral', { noShadow: true }), box(1.87, 1.17, base + 4.95, 0.12, 0.12, 0.08, 'lamp', { noShadow: true }));
	s.push(box(3.9, 2.2, base + 3.2, 0.5, 0.5, 0.3, 'coral'));
	return s;
}

/* ── Education: a library with a portico, and a stack of books ── */

function education(): Solid[] {
	const z = P;
	const s: Solid[] = [];
	s.push(...tree(0.45, 3.9, z, 1), ...tree(4.5, 4.7, 0, 0.8), ...lamp(4.85, 0.3, 0), ...bench(0.4, 4.6, z));

	const hall = box(1.4, 0.75, z, 2.3, 3.5, 1.5, 'sun');
	hall.decals = [
		...windows('x', { u0: 0.95, u1: 2.2, v0: z + 0.55, v1: z + 1.2, cols: 2, rows: 1, lit: 0.8, seed: 2 }),
		...windows('x', { u0: 2.9, u1: 4.05, v0: z + 0.55, v1: z + 1.2, cols: 2, rows: 1, lit: 0.8, seed: 3 }),
		rect('x', 2.2, z + 0.15, 2.8, z + 0.95, 'ink'),
		...windows('y', { u0: 1.6, u1: 3.5, v0: z + 0.25, v1: z + 1.3, cols: 4, rows: 2, lit: 0.7, seed: 4 }),
	];
	s.push(hall, roof(1.3, 0.65, z + 1.5, 2.5, 3.7, 0.7, 'slate', 'x'));

	// Portico: floor, columns, entablature and a pediment facing the road.
	s.push(box(3.7, 0.55, z, 0.9, 3.9, 0.15, 'cream', { noShadow: true }), box(4.6, 0.8, z, 0.2, 3.4, 0.09, 'cream', { noShadow: true }), box(4.8, 1.0, z, 0.15, 3.0, 0.04, 'cream', { noShadow: true }));
	for (const y of [0.7, 1.6, 3.4, 4.3]) s.push(box(4.25, y - 0.1, z + 0.15, 0.2, 0.2, 1.35, 'sun', { noShadow: true }));
	s.push(box(3.7, 0.55, z + 1.5, 0.85, 3.9, 0.2, 'sun'));
	const ped = roof(3.7, 0.5, z + 1.7, 0.95, 4.0, 0.65, 'sun', 'x');
	ped.decals = [{ f: 'x', u0: 0, v0: 0, u1: 0, v1: 0, c: 'cream', pts: [[1.0, z + 1.76], [4.0, z + 1.76], [2.5, z + 2.2]] }];
	s.push(ped);

	// Giant books, stacked and a little crooked.
	const books: [number, number, number, number, number, string][] = [
		[0.2, 0.9, 1.1, 1.5, 0.3, 'coral'],
		[0.3, 1.0, 0.95, 1.35, 0.28, 'teal'],
		[0.15, 0.85, 1.1, 1.5, 0.26, 'gold'],
		[0.3, 0.95, 0.95, 1.4, 0.24, 'slate'],
	];
	let bz = z;
	for (const [x, y, w, d, h, c] of books) {
		const b = box(x, y, bz, w, d, h, c);
		b.decals = [rect('x', y + 0.06, bz + 0.05, y + d - 0.05, bz + h - 0.05, 'sun'), rect('y', x + 0.05, bz + 0.06, x + w - 0.05, bz + h - 0.06, 'cream')];
		s.push(b);
		bz += h;
	}
	return s;
}

/* ── Tools: a factory with a sawtooth roof, a chimney and a gear ── */

function tools(): Solid[] {
	const z = P;
	const s: Solid[] = [];
	s.push(...tree(0.4, 4.6, z, 0.9), ...lamp(4.8, 4.75, 0));
	const body = box(0.6, 0.6, z, 3.6, 3.8, 1.6, 'coral');
	body.decals = [
		{ f: 'x', u0: 0, v0: 0, u1: 0, v1: 0, c: 'ink', pts: gear(2.5, z + 0.85, 0.58, 8) },
		{ f: 'x', u0: 0, v0: 0, u1: 0, v1: 0, c: 'coral', pts: gear(2.5, z + 0.85, 0.2, 8) },
		rect('x', 0.9, z + 0.55, 1.5, z + 1.05, 'ink'),
		rect('x', 3.5, z + 0.55, 3.9, z + 1.05, 'ink'),
		rect('y', 1.3, z, 2.5, z + 0.95, 'ink'),
		rect('y', 1.25, z + 1.0, 2.55, z + 1.08, 'cream'),
		...windows('y', { u0: 2.75, u1: 4.0, v0: z + 0.55, v1: z + 1.2, cols: 3, rows: 1, lit: 0.55, seed: 9 }),
		...windows('y', { u0: 0.75, u1: 1.15, v0: z + 0.55, v1: z + 1.2, cols: 1, rows: 1, lit: 0.55, seed: 10 }),
	];
	s.push(body);
	const top = z + 1.6;
	for (let i = 0; i < 4; i++) {
		const y0 = 0.6 + i * 0.95;
		const t = roof(0.6, y0, top, 3.6, 0.95, 0.55, 'coral', 'x', { at: 1 });
		t.decals = windows('y', { u0: 0.8, u1: 4.0, v0: top + 0.1, v1: top + 0.45, cols: 5, rows: 1, lit: 0.85, seed: 20 + i, fill: 0.7 });
		s.push(t);
	}
	s.push(box(4.3, 0.7, z, 0.5, 0.5, 3.2, 'coral'), box(4.25, 0.65, z + 3.2, 0.6, 0.6, 0.15, 'ink'));
	s.push(pyr(4.33, 0.73, z + 3.45, 0.44, 0.44, 0.4, 'sun', { anim: 'smoke', noShadow: true }), pyr(4.4, 0.8, z + 4.0, 0.3, 0.3, 0.3, 'sun', { anim: 'smoke2', noShadow: true }));
	// Crates by the loading door.
	s.push(box(2.9, 4.5, z, 0.42, 0.4, 0.4, 'gold'), box(3.4, 4.55, z, 0.4, 0.4, 0.3, 'gold'), box(3.0, 4.5, z + 0.4, 0.3, 0.3, 0.24, 'cream'));
	s.push(box(1.3, 4.4, z + 0.85, 1.2, 0.3, 0.07, 'ink', { noShadow: true }));
	return s;
}

/* ── Roadmap: a stepped ziggurat with a stair path and flags ── */

function roadmap(): Solid[] {
	const z = P;
	const s: Solid[] = [];
	s.push(...tree(0.3, 3.8, z, 0.8), ...lamp(4.85, 0.3, 0));
	const tiers: [number, number, number, number][] = [
		[0.3, 0.2, 4.4, 3.6],
		[0.8, 0.7, 3.4, 2.6],
		[1.3, 1.2, 2.4, 1.6],
		[1.8, 1.7, 1.4, 0.6],
	];
	tiers.forEach(([x, y, w, d], i) => {
		const t = box(x, y, z + i * 0.5, w, d, 0.5, 'leaf');
		// The stair path climbs the middle of the road side.
		const c = y + d / 2;
		t.decals = [rect('x', c - 0.3, t.z, c + 0.3, t.z + 0.5, 'path'), rect('t', x + w - 0.5, c - 0.3, x + w, c + 0.3, 'path')];
		if (i === 3) t.decals.push(rect('t', x + 0.2, c - 0.2, x + 0.5, c + 0.2, 'path'));
		s.push(t);
	});
	// Milestones on three ledges and one at the top.
	s.push(...flag(0.4, 0.3, z + 0.5, 0.6, 'teal'), ...flag(0.95, 3.1, z + 1.0, 0.6, 'coral'), ...flag(3.9, 1.05, z + 1.5, 0.6, 'sun'));
	s.push(box(2.0, 1.8, z + 2.0, 0.6, 0.4, 0.3, 'path'), ...flag(2.1, 1.9, z + 2.3, 1.0, 'gold'));
	return s;
}

/* ── RL: a low board for the gridworld ──────────────────── */

export const BOARD = { x: 0.25, y: 0.25, cell: 0.75, z: 0.25 };

function rl(): Solid[] {
	const s: Solid[] = [];
	s.push(...lamp(4.9, 0.1, 0));
	s.push(box(0.125, 0.125, P, 4.75, 4.75, 0.125, 'ink'));
	return s;
}

/* ── Projects: a build site with scaffold and a tower crane ── */

function projects(): Solid[] {
	const z = P;
	const s: Solid[] = [];
	s.push(...lamp(0.2, 4.8, 0), pyr(0.1, 4.0, z, 0.8, 0.8, 0.45, 'path'), box(0.9, 4.3, z, 0.4, 0.35, 0.3, 'cream'), box(1.4, 4.4, z, 0.4, 0.35, 0.3, 'cream'));
	const f1 = wall(box(0.6, 0.8, z, 2.8, 3.0, 0.9, 'gold'), 0, 5, 1, { mb: 0.2, mt: 0.2, lit: 0.5, seed: 5 });
	f1.decals!.push(rect('y', 1.7, z, 2.3, z + 0.55, 'ink'));
	s.push(f1);
	const slab = z + 0.9;
	s.push(box(0.6, 0.8, slab, 2.8, 3.0, 0.1, 'path'));
	// Second floor: back walls only, with open frames at the front.
	const f2 = z + 1.0;
	s.push(wall(box(0.6, 0.8, f2, 2.8, 0.2, 0.8, 'gold'), 0, 0, 1), wall(box(0.6, 1.0, f2, 0.2, 2.8, 0.8, 'gold'), 0, 0, 1));
	for (const [x, y] of [[3.2, 0.8], [3.2, 3.6], [0.6, 3.6], [1.9, 3.6], [3.2, 2.2]]) s.push(box(x, y, f2, 0.2, 0.2, 0.8, 'ink', { noShadow: true }));
	s.push(box(3.2, 0.8, f2 + 0.8, 0.2, 3.0, 0.07, 'ink', { noShadow: true }));
	s.push(box(0.6, 3.6, f2 + 0.8, 2.8, 0.2, 0.07, 'ink', { noShadow: true }));
	// Scaffold on the road side: poles and two walkways.
	for (const y of [1.0, 2.0, 3.0, 3.7]) s.push(box(3.65, y, z, 0.07, 0.07, 1.9, 'ink', { noShadow: true }));
	s.push(box(3.4, 0.9, z + 0.6, 0.3, 2.9, 0.06, 'path', { noShadow: true }), box(3.4, 0.9, z + 1.25, 0.3, 2.9, 0.06, 'path', { noShadow: true }));
	// Tower crane: mast, jib, counterweight, and a crate that bobs.
	const mx = 4.1;
	const my = 0.9;
	s.push(box(mx, my, z, 0.24, 0.24, 4.0, 'coral'));
	s.push(box(mx - 0.05, my - 0.05, z + 4.0, 0.34, 0.34, 0.22, 'ink'));
	s.push(box(1.7, my + 0.06, z + 4.22, 2.4, 0.12, 0.1, 'coral', { noShadow: true }));
	s.push(box(mx + 0.34, my + 0.04, z + 4.22, 0.5, 0.16, 0.1, 'coral', { noShadow: true }), box(mx + 0.6, my, z + 4.0, 0.22, 0.24, 0.22, 'ink'));
	s.push(box(2.12, my + 0.075, z + 3.0, 0.03, 0.03, 1.2, 'ink', { anim: 'bob', noShadow: true }), box(1.9, my - 0.06, z + 2.75, 0.46, 0.34, 0.25, 'gold', { anim: 'bob', noShadow: true }));
	return s;
}

/* ── Blog: a print house with a sheet coming off a roller ── */

function blog(): Solid[] {
	const z = P;
	const s: Solid[] = [];
	s.push(...tree(0.35, 4.55, z, 0.9), ...lamp(4.8, 4.75, 0));
	const body = box(0.6, 0.8, z, 3.2, 3.4, 1.6, 'cream');
	body.decals = [
		...windows('x', { u0: 1.0, u1: 2.2, v0: z + 0.5, v1: z + 1.3, cols: 2, rows: 1, lit: 0.8, seed: 6, fill: 0.6 }),
		...windows('x', { u0: 2.9, u1: 3.7, v0: z + 0.5, v1: z + 1.3, cols: 1, rows: 1, lit: 0.8, seed: 7, fill: 0.6 }),
		rect('x', 2.3, z, 2.75, z + 0.9, 'ink'),
		...windows('y', { u0: 0.85, u1: 3.55, v0: z + 0.5, v1: z + 1.3, cols: 4, rows: 1, lit: 0.7, seed: 8, fill: 0.6 }),
		rect('y', 0.7, z + 1.35, 3.7, z + 1.5, 'ink'),
	];
	s.push(body);
	// Striped awning over the door.
	for (let i = 0; i < 4; i++) s.push(box(3.8, 2.0 + i * 0.25, z + 0.85, 0.28, 0.25, 0.06, i % 2 ? 'sun' : 'coral', { noShadow: true }));
	const top = z + 1.6;
	s.push(box(0.6, 0.8, top, 3.2, 3.4, 0.12, 'ink', { noShadow: true }));
	// The press on the roof: two uprights, a roller, and the sheet.
	s.push(box(1.7, 1.3, top + 0.12, 0.3, 0.3, 0.55, 'ink'), box(1.7, 3.0, top + 0.12, 0.3, 0.3, 0.55, 'ink'));
	s.push(box(1.75, 1.3, top + 0.67, 0.2, 2.0, 0.25, 'coral', { noShadow: true }));
	const sheet = box(1.82, 1.5, top + 0.92, 0.04, 1.6, 2.3, 'sun');
	const lines: Decal[] = [];
	for (let i = 0; i < 9; i++) {
		const v = top + 3.05 - i * 0.22;
		const len = i === 8 ? 0.7 : i % 4 === 3 ? 1.0 : 1.3;
		lines.push(rect('x', 1.62 + 0.08, v - 0.06, 1.5 + len, v, 'ink'));
	}
	lines[0] = rect('x', 1.7, top + 3.0, 2.6, top + 3.12, 'coral');
	sheet.decals = lines;
	s.push(sheet);
	// A pallet of paper.
	s.push(box(3.9, 4.45, z, 0.55, 0.45, 0.3, 'sun'), box(3.9, 4.45, z + 0.3, 0.55, 0.45, 0.2, 'sun'), box(4.0, 3.95, z, 0.4, 0.4, 0.26, 'sun'));
	return s;
}

/* ── Game: a castle keep with a broken wall and an ember fire ── */

function game(): Solid[] {
	const z = P;
	const s: Solid[] = [];
	s.push(...tree(0.15, 3.75, z, 0.7), ...lamp(4.85, 0.3, 0));
	const wallH = 1.1;
	const keep = wall(box(1.0, 0.9, z, 1.4, 1.3, 2.4, 'ink'), 2, 2, 3, { lit: 0.5, seed: 31, m: 0.25, mb: 0.55 });
	s.push(keep);
	// Back walls are whole; the road side and the front are broken and low,
	// so the court and its fire stay in view.
	s.push(box(0.5, 0.4, z, 4.0, 0.35, wallH, 'ink'), box(0.5, 0.75, z, 0.35, 2.85, wallH, 'ink'));
	s.push(box(4.15, 0.4, z, 0.35, 0.9, wallH, 'ink'), box(4.15, 2.3, z, 0.35, 0.5, 0.35, 'ink'));
	s.push(box(0.85, 3.25, z, 1.2, 0.35, 0.4, 'ink'), box(3.5, 3.25, z, 1.0, 0.35, 0.7, 'ink'));
	// Corner towers with pointed caps.
	for (const [x, y, h] of [[0.4, 0.3, 2.0], [4.0, 0.3, 1.7]]) {
		const t = wall(box(x, y, z, 0.7, 0.7, h, 'ink'), 1, 1, 2, { lit: 0.6, seed: x * 9, m: 0.17, mb: 0.7, mt: 0.45 });
		s.push(t, pyr(x - 0.08, y - 0.08, z + h, 0.86, 0.86, 0.6, 'coral'));
	}
	
	// Crenellations on the keep and on the tall wall pieces.
	for (let i = 0; i < 3; i++) s.push(box(1.0 + i * 0.52, 0.9, z + 2.4, 0.26, 0.26, 0.2, 'ink', { noShadow: true }));
	for (let i = 0; i < 3; i++) s.push(box(1.0, 1.4 + i * 0.4, z + 2.4, 0.26, 0.2, 0.2, 'ink', { noShadow: true }));
	s.push(box(2.14, 0.9, z + 2.4, 0.26, 0.26, 0.2, 'ink', { noShadow: true }));
	for (let i = 0; i < 4; i++) s.push(box(1.0 + i * 0.95, 0.4, z + wallH, 0.3, 0.35, 0.18, 'ink', { noShadow: true }));
	// Rubble from the broken wall.
	s.push(box(4.55, 1.4, z, 0.25, 0.22, 0.14, 'ink', { noShadow: true }), box(4.6, 2.0, z, 0.22, 0.2, 0.1, 'slate', { noShadow: true }), box(2.7, 3.65, z, 0.24, 0.2, 0.12, 'slate', { noShadow: true }));
	// The ember: glow on the ground, crossed logs, flames.
	s.push(box(2.3, 1.6, z, 2.0, 1.8, 0.01, 'coral', { anim: 'ember', noShadow: true }));
	s.push(box(2.95, 2.4, z, 0.7, 0.14, 0.12, 'gold', { noShadow: true }), box(3.08, 2.12, z + 0.12, 0.14, 0.7, 0.12, 'gold', { noShadow: true }));
	s.push(pyr(2.95, 2.2, z + 0.22, 0.7, 0.7, 0.75, 'coral', { anim: 'flame', noShadow: true }), pyr(3.1, 2.35, z + 0.22, 0.4, 0.4, 0.8, 'lamp', { anim: 'flame2', noShadow: true }));
	return s;
}

/* ── Assembly ───────────────────────────────────────────── */

const SIZE: Record<BuildingId, [number, number]> = {
	work: [5, 5],
	education: [5, 5],
	tools: [5, 5],
	roadmap: [5, 4],
	rl: [5, 5],
	projects: [5, 5],
	blog: [5, 5],
	game: [5, 4],
};

const make: Record<BuildingId, () => Solid[]> = { work, education, tools, roadmap, rl, projects, blog, game };

function build(id: BuildingId): Built {
	const [w, d] = SIZE[id];
	const parts = make[id]();
	const solids = sortSolids(parts);
	const plot = { x0: 0, x1: w, y0: 0, y1: d };
	return {
		id,
		w,
		d,
		plinth: draw(box(0, 0, 0, w, d, P, 'path')),
		shadow: shadowPath(solids, plot),
		solids: solids.map(draw),
		hit: hitPath([box(0, 0, 0, w, d, P, 'path'), ...solids], plot),
		top: topOf(solids),
	};
}

export const IDS: BuildingId[] = ['work', 'projects', 'rl', 'tools', 'education', 'blog', 'game', 'roadmap'];

export const BUILT = Object.fromEntries(IDS.map((id) => [id, build(id)])) as Record<BuildingId, Built>;

export interface Plot {
	id: BuildingId;
	/** World position of the plot's origin corner. */
	x: number;
	y: number;
	col: 'A' | 'B';
	label: string;
	href: string;
}

/** Column A sits behind the road (low x), column B in front of it. */
export const PLOTS: Plot[] = [
	{ id: 'work', x: 1, y: 1, col: 'A', label: 'Work', href: '/work' },
	{ id: 'education', x: 1, y: 7, col: 'A', label: 'Education', href: '/education' },
	{ id: 'tools', x: 1, y: 13, col: 'A', label: 'Tools', href: '/tools' },
	{ id: 'roadmap', x: 1, y: 19, col: 'A', label: 'Roadmap', href: '/roadmap' },
	{ id: 'rl', x: 8, y: 1, col: 'B', label: 'RL', href: '/rl' },
	{ id: 'projects', x: 8, y: 7, col: 'B', label: 'Projects', href: '/projects' },
	{ id: 'blog', x: 8, y: 13, col: 'B', label: 'Blog', href: '/blog' },
	{ id: 'game', x: 8, y: 19, col: 'B', label: 'Game', href: '/game' },
];
