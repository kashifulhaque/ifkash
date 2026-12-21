/**
 * Turns a Gridworld into what the board draws: a tint per cell, the greedy
 * arrow, and where the agent and goal are. Geometry is computed once.
 */
import { BOARD } from './buildings';
import { ACTIONS, DC, DR, SIZE, Gridworld } from './gridworld';
import { box, draw, poly, proj, type Drawn, type Pt } from './iso';

const { x: BX, y: BY, cell: CS, z: BZ } = BOARD;
const centre = (i: number): [number, number] => [BX + ((i % SIZE) + 0.5) * CS, BY + (Math.floor(i / SIZE) + 0.5) * CS];

/** Flat diamond for every cell, inset a little so the dark board shows as grid lines. */
export const CELL_PATHS: string[] = Array.from({ length: SIZE * SIZE }, (_, i) => {
	const [cx, cy] = centre(i);
	const h = CS / 2 - 0.055;
	return poly([proj(cx - h, cy - h, BZ), proj(cx + h, cy - h, BZ), proj(cx + h, cy + h, BZ), proj(cx - h, cy + h, BZ)]);
});

/** Arrow outlines, one per cell and action, lying on the board. */
export const ARROW_PATHS: string[][] = Array.from({ length: SIZE * SIZE }, (_, i) => {
	const [cx, cy] = centre(i);
	return Array.from({ length: ACTIONS }, (_, a) => {
		// Local frame: f points the way, s points sideways.
		const fx = DC[a];
		const fy = DR[a];
		const sx = -fy;
		const sy = fx;
		const at = (f: number, s: number): Pt => proj(cx + fx * f + sx * s, cy + fy * f + sy * s, BZ + 0.004);
		return poly([at(0.2, 0), at(0.02, 0.17), at(0.02, 0.07), at(-0.19, 0.07), at(-0.19, -0.07), at(0.02, -0.07), at(0.02, -0.17)]);
	});
});

export const cellOrigin = (i: number): Pt => {
	const [cx, cy] = centre(i);
	return proj(cx, cy, BZ);
};

export const WALL_DRAW: Record<number, Drawn> = {};
export const wallDraw = (i: number): Drawn => {
	if (!WALL_DRAW[i]) {
		const [cx, cy] = centre(i);
		const h = CS / 2 - 0.07;
		WALL_DRAW[i] = draw(box(cx - h, cy - h, BZ, h * 2, h * 2, 0.3, 'slate', { noShadow: true }));
	}
	return WALL_DRAW[i];
};

export const flagDraw = (i: number): Drawn[] => {
	const [cx, cy] = centre(i);
	return [draw(box(cx - 0.025, cy - 0.025, BZ, 0.05, 0.05, 0.75, 'ink')), draw(box(cx - 0.025, cy + 0.025, BZ + 0.48, 0.03, 0.3, 0.2, 'coral'))];
};

export const AGENT_DRAW: Drawn = draw(box(-0.17, -0.17, 0, 0.34, 0.34, 0.34, 'coral'));
export const PIT_PATH = (i: number) => {
	const [cx, cy] = centre(i);
	const h = CS / 2 - 0.14;
	return poly([proj(cx - h, cy - h, BZ + 0.004), proj(cx + h, cy - h, BZ + 0.004), proj(cx + h, cy + h, BZ + 0.004), proj(cx - h, cy + h, BZ + 0.004)]);
};

export interface GridView {
	/** Teal share per cell, 0 to 70. */
	tint: number[];
	/** Greedy action per cell, or -1 when nothing is learned there. */
	best: number[];
	agent: number;
	goal: number;
	pit: number;
	walls: number[];
	/** Counts up every step so the hop animation restarts. */
	n: number;
}

export function viewOf(gw: Gridworld, n: number): GridView {
	const tint: number[] = [];
	const best: number[] = [];
	for (let s = 0; s < SIZE * SIZE; s++) {
		const m = gw.maxQ(s);
		tint.push(gw.isWall(s) ? 0 : Math.round(70 * Math.min(1, Math.max(0, (m + 0.1) / 1.0))));
		let b = -1;
		if (gw.learned && !gw.isWall(s) && s !== gw.layout.goal && s !== gw.layout.pit) {
			const row = Array.from({ length: ACTIONS }, (_, a) => gw.q[s * ACTIONS + a]);
			const top = Math.max(...row);
			// Only draw an arrow where the agent has actually tried something.
			if (top !== 0 || row.some((v) => v !== 0)) b = row.indexOf(top);
		}
		best.push(b);
	}
	return { tint, best, agent: gw.pos, goal: gw.layout.goal, pit: gw.layout.pit, walls: [...gw.layout.walls], n };
}
