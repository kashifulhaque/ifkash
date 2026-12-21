/**
 * A tiny tabular Q-learning agent on a 6x6 grid. Pure and seeded, so the
 * same seed always learns the same way. No DOM, no timers: the caller
 * decides how fast to call `step`.
 */

export const SIZE = 6;
export const ACTIONS = 4;
/** Row and column deltas for up, right, down, left. */
export const DR = [-1, 0, 1, 0];
export const DC = [0, 1, 0, -1];

export interface Layout {
	start: number;
	goal: number;
	pit: number;
	walls: number[];
}

/** Cells are numbered row * SIZE + column. Row 0 is the back of the board. */
export const cell = (r: number, c: number) => r * SIZE + c;

export const LAYOUT: Layout = {
	start: cell(5, 0),
	goal: cell(0, 5),
	pit: cell(3, 3),
	walls: [cell(1, 1), cell(1, 2), cell(3, 1), cell(4, 1), cell(2, 4), cell(5, 4)],
};

/** Goals the world rotates through once the agent has converged. */
export const GOALS = [cell(0, 5), cell(5, 5), cell(2, 2), cell(4, 3), cell(0, 2)];

export interface Params {
	alpha: number;
	gamma: number;
	epsilon: number;
	epsilonMin: number;
	epsilonDecay: number;
	stepReward: number;
	maxSteps: number;
}

export const PARAMS: Params = {
	alpha: 0.5,
	gamma: 0.95,
	epsilon: 0.5,
	epsilonMin: 0.05,
	epsilonDecay: 0.93,
	stepReward: -0.02,
	maxSteps: 90,
};

/** Small, fast, seedable generator. */
export function mulberry32(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export interface StepResult {
	from: number;
	to: number;
	action: number;
	/** True when the episode ended on this step (goal, pit or step cap). */
	done: boolean;
}

export class Gridworld {
	readonly layout: Layout;
	readonly params: Params;
	q = new Float64Array(SIZE * SIZE * ACTIONS);
	pos: number;
	epsilon: number;
	episode = 0;
	steps = 0;
	/** Step counts of finished episodes, oldest first. */
	history: number[] = [];
	private rng: () => number;
	private seed: number;
	private wall: Set<number>;

	constructor(seed = 7, layout: Layout = LAYOUT, params: Params = PARAMS) {
		this.seed = seed;
		this.layout = { ...layout, walls: [...layout.walls] };
		this.params = params;
		this.rng = mulberry32(seed);
		this.pos = layout.start;
		this.epsilon = params.epsilon;
		this.wall = new Set(layout.walls);
	}

	reset() {
		this.q.fill(0);
		this.rng = mulberry32(this.seed);
		this.pos = this.layout.start;
		this.epsilon = this.params.epsilon;
		this.episode = 0;
		this.steps = 0;
		this.history = [];
	}

	isWall(s: number) {
		return this.wall.has(s);
	}

	/** Where an action leads. Walls and edges leave the agent in place. */
	next(s: number, a: number): number {
		const r = Math.floor(s / SIZE) + DR[a];
		const c = (s % SIZE) + DC[a];
		if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) return s;
		const n = cell(r, c);
		return this.wall.has(n) ? s : n;
	}

	maxQ(s: number): number {
		let m = -Infinity;
		for (let a = 0; a < ACTIONS; a++) m = Math.max(m, this.q[s * ACTIONS + a]);
		return m;
	}

	/** Best action, breaking ties with the seeded generator. */
	greedy(s: number): number {
		let best = [0];
		let m = this.q[s * ACTIONS];
		for (let a = 1; a < ACTIONS; a++) {
			const v = this.q[s * ACTIONS + a];
			if (v > m + 1e-9) {
				m = v;
				best = [a];
			} else if (Math.abs(v - m) <= 1e-9) best.push(a);
		}
		return best[Math.floor(this.rng() * best.length)];
	}

	/** True once the table holds a policy worth drawing. */
	get learned(): boolean {
		return this.episode >= 2 && this.history.some((n) => n < this.params.maxSteps);
	}

	step(): StepResult {
		const { alpha, gamma, stepReward, maxSteps } = this.params;
		const s = this.pos;
		const a = this.rng() < this.epsilon ? Math.floor(this.rng() * ACTIONS) : this.greedy(s);
		const n = this.next(s, a);
		const goal = n === this.layout.goal;
		const pit = n === this.layout.pit;
		const reward = goal ? 1 : pit ? -1 : stepReward;
		const target = goal || pit ? reward : reward + gamma * this.maxQ(n);
		const i = s * ACTIONS + a;
		this.q[i] += alpha * (target - this.q[i]);
		this.pos = n;
		this.steps++;
		const done = goal || pit || this.steps >= maxSteps;
		if (done) {
			this.history.push(this.steps);
			this.episode++;
			this.steps = 0;
			this.pos = this.layout.start;
			this.epsilon = Math.max(this.params.epsilonMin, this.epsilon * this.params.epsilonDecay);
		}
		return { from: s, to: n, action: a, done };
	}

	/** Length of the shortest safe route from start to goal, or null. */
	shortest(): number | null {
		const dist = new Map([[this.layout.start, 0]]);
		const queue = [this.layout.start];
		for (let i = 0; i < queue.length; i++) {
			const s = queue[i];
			if (s === this.layout.goal) return dist.get(s)!;
			for (let a = 0; a < ACTIONS; a++) {
				const n = this.next(s, a);
				if (dist.has(n) || n === this.layout.pit) continue;
				dist.set(n, dist.get(s)! + 1);
				queue.push(n);
			}
		}
		return null;
	}

	/** Last few episodes all took (nearly) the shortest route. */
	get converged(): boolean {
		const best = this.shortest();
		if (best === null || this.history.length < 5) return false;
		return this.history.slice(-4).every((n) => n <= best + 2) && this.epsilon <= 0.12;
	}

	/** Moves the goal, keeping what was learned so the agent has to adapt. */
	moveGoal(goal: number) {
		this.layout.goal = goal;
		this.epsilon = Math.max(this.epsilon, 0.35);
		this.history = this.history.slice(-1);
	}

	/** Trains without drawing, for reduced motion and the static picture. */
	train(episodes: number) {
		const target = this.episode + episodes;
		let guard = 0;
		while (this.episode < target && guard++ < 200000) this.step();
	}
}
