<script context="module" lang="ts">
  import { BUILT, PLOTS, type BuildingId } from "./buildings";
  import { box, draw, poly, proj, sortSolids, windows } from "./iso";

  /** The board: 14 by 24 tiles, 0.5 thick. */
  const W = 14;
  const D = 24;
  const slab = draw(box(0, 0, -0.5, W, D, 0.5, "ground"));

  const lineGrid = (() => {
    let d = "";
    for (let x = 1; x < W; x++) d += `M${proj(x, 0).join(" ")}L${proj(x, D).join(" ")}`;
    for (let y = 1; y < D; y++) d += `M${proj(0, y).join(" ")}L${proj(W, y).join(" ")}`;
    return d;
  })();

  const rect = (x0: number, y0: number, x1: number, y1: number) => poly([proj(x0, y0), proj(x1, y0), proj(x1, y1), proj(x0, y1)]);

  // Lanes run between plots in both columns; the road runs the full length.
  const lanes = [6, 12, 18, 23].flatMap((y) => [rect(1, y, 6, y + 1), rect(8, y, 13, y + 1)]).join("");
  const road = rect(6, 0, 8, D);
  const dashes = Array.from({ length: 20 }, (_, i) => rect(6.96, 0.3 + i * 1.2, 7.04, 0.3 + i * 1.2 + 0.6)).join("");
  const zebra = [6, 12, 18, 23]
    .flatMap((y) => Array.from({ length: 5 }, (_, i) => rect(6.2 + i * 0.35, y + 0.15, 6.2 + i * 0.35 + 0.18, y + 0.85)))
    .join("");

  // A tram that drives the road. It is drawn once at y = 0 and slid down it.
  const tram = sortSolids([
    box(7.12, 0, 0.05, 0.62, 2.4, 0.12, "ink", { noShadow: true }),
    box(7.1, 0, 0.17, 0.66, 2.4, 0.55, "coral", {
      noShadow: true,
      decals: [
        ...windows("x", { u0: 0.2, u1: 2.2, v0: 0.3, v1: 0.6, cols: 5, rows: 1, lit: 0.85, seed: 41, fill: 0.7 }),
        { f: "y", u0: 7.2, v0: 0.3, u1: 7.66, v1: 0.62, c: "lit" },
      ],
    }),
    box(7.16, 0.06, 0.72, 0.54, 2.28, 0.09, "sun", { noShadow: true }),
  ]).map(draw);

  const COLS = ["A", "B"] as const;
  /** Slides a painted road name up the road, clear of the building in front of it. */
  const nameShift: Partial<Record<BuildingId, number>> = { education: 1.5, tools: 0.8 };
  const order = (col: "A" | "B") => PLOTS.filter((p) => p.col === col);
</script>

<script lang="ts">
  import { onMount } from "svelte";
  import { indexRows } from "../shared";
  import { prefersReducedMotion } from "$lib/motion";
  import Art from "./Art.svelte";
  import Gridboard from "./Gridboard.svelte";
  import { GOALS, LAYOUT, Gridworld } from "./gridworld";
  import { viewOf } from "./gridview";

  const VB = { x: -768, y: -146, w: 1216, h: 774 };
  const desc: Record<string, string> = Object.fromEntries(indexRows.map((r) => [r.href, r.desc]));

  let root: HTMLElement;
  let mapWidth = 1216;
  $: scale = mapWidth / VB.w;

  let active: BuildingId | null = null;
  let paused = false;
  let offscreen = false;
  let tabHidden = false;
  let reduced = false;
  $: idle = paused || offscreen || tabHidden;

  /* ── The learner ───────────────────────────────────────── */

  const SEED = 7;
  const gw = new Gridworld(SEED);
  let n = 0;
  let view = viewOf(gw, n);
  let episode = 0;
  let lastSteps = 0;
  let recent: number[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  let holdFrom = 0;
  let goalIx = 0;

  /** Slow enough at first to watch it wander, then quicker as it improves. */
  const stepsPerSecond = () => Math.min(28, 5 + gw.episode * 1.2);

  function publish() {
    n++;
    view = viewOf(gw, n);
    episode = gw.episode;
    recent = gw.history.slice(-24);
    lastSteps = recent.length ? recent[recent.length - 1] : 0;
  }

  function tick() {
    const r = gw.step();
    if (r.done) {
      if (gw.converged && !holdFrom) holdFrom = performance.now();
      // Once it is efficient, let visitors watch for a while, then move the goal.
      if (holdFrom && performance.now() - holdFrom > 14000) {
        holdFrom = 0;
        do goalIx = (goalIx + 1) % GOALS.length;
        while (GOALS[goalIx] === gw.layout.goal);
        gw.moveGoal(GOALS[goalIx]);
      }
    }
    publish();
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (idle || reduced) return;
    timer = setTimeout(tick, 1000 / stepsPerSecond());
  }

  function startOver() {
    gw.layout.goal = LAYOUT.goal;
    goalIx = 0;
    holdFrom = 0;
    gw.reset();
    if (reduced) settle();
    publish();
    schedule();
  }

  /** Reduced motion: no wandering, just show what training would have learned. */
  function settle() {
    gw.train(220);
    gw.pos = gw.layout.start;
  }

  $: idle, schedule();

  const toggle = () => (paused = !paused);

  onMount(() => {
    reduced = prefersReducedMotion();
    if (reduced) {
      settle();
      publish();
    }
    const io = new IntersectionObserver(([e]) => (offscreen = !e.isIntersecting), { threshold: 0 });
    io.observe(root);
    const onVis = () => (tabHidden = document.hidden);
    document.addEventListener("visibilitychange", onVis);
    schedule();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(timer);
    };
  });

  const labelWidth = (s: string) => Math.round(s.length * 8.6 + 26);
</script>

<div class="town" class:town-idle={idle} bind:this={root} bind:clientWidth={mapWidth}>
  <div class="hero-slot"><slot name="hero" /></div>

  <svg class="map" viewBox="{VB.x} {VB.y} {VB.w} {VB.h}" role="group" aria-label="A small town. Each building is a section of the site." >
    <!-- Ground, road and lanes -->
    <g aria-hidden="true">
      <g style="--c:var(--iso-ground)" class="ground">
        <path class="t" d={slab.t} />
        <path class="r" d={slab.r} />
        <path class="l" d={slab.l} />
      </g>
      <path class="grid" d={lineGrid} />
      <path class="lane" d={lanes} />
      <path class="road" d={road} />
      <path class="mark" d={dashes} />
      <path class="mark" d={zebra} />
    </g>

    <!-- Names painted on the pavement beside each plot: the road half for column A,
         the board's front edge for column B. Painted on the ground, so everything
         that stands or drives covers them. The links carry the same names. -->
    <g aria-hidden="true" class="paint">
      {#each PLOTS as p}
        {@const [px, py] = proj(p.col === "A" ? 6.62 : 13.7, p.y + BUILT[p.id].d - 0.3 - (nameShift[p.id] ?? 0))}
        <text transform="translate({px} {py}) matrix(1 -0.5 1 0.5 0 0)" class="road-name">{p.label.toUpperCase()}</text>
      {/each}
    </g>

    {#each COLS as col}
      {#if col === "B"}
        <!-- The tram stays in the road, so painting it between the columns is always right. -->
        <g aria-hidden="true" class="tram-run">
          <g class="tram">
            {#each tram as s}
              <g style="--c:var(--iso-{s.c})">
                <path class="t" d={s.t} />
                <path class="r" d={s.r} />
                <path class="l" d={s.l} />
                {#each s.decals as d}
                  <path class={d.c === "lit" ? "wl" : "t"} d={d.d} />
                {/each}
              </g>
            {/each}
          </g>
        </g>
      {/if}
      {#each order(col) as p (p.id)}
        {@const b = BUILT[p.id]}
        {@const [ox, oy] = proj(p.x, p.y)}
        <a
          href={p.href}
          class="plot"
          aria-label="{p.label}: {desc[p.href]}"
          on:pointerenter={() => (active = p.id)}
          on:pointerleave={() => (active = active === p.id ? null : active)}
          on:focus={() => (active = p.id)}
          on:blur={() => (active = active === p.id ? null : active)}
        >
          <g transform="translate({ox} {oy})">
            <g class="enter" style="--delay:{Math.round(((p.x + p.y) / 32) * 700)}ms">
              <g class="lift">
                <Art {b}>
                  {#if p.id === "rl"}<Gridboard {view} hop={!reduced} />{/if}
                </Art>
              </g>
            </g>
            <path class="hit" d={b.hit} />
            <path class="ring" d={b.hit} />
          </g>
        </a>
      {/each}
    {/each}

    <!-- Upright signs, kept at screen size, shown on hover and focus. -->
    <g aria-hidden="true" class="signs">
      {#each PLOTS as p}
        {@const [px, py] = proj(p.x + 2.5, p.y + 2.5)}
        {@const lw = labelWidth(p.label)}
        <g transform="translate({px} {Math.max(VB.y + 36, py + BUILT[p.id].top - 40)}) scale({1 / scale})" class="sign" class:on={active === p.id}>
          <rect x={-lw / 2} y="4" width={lw} height="30" class="side" />
          <rect x={-lw / 2} y="0" width={lw} height="30" class="face" />
          <text x="0" y="20" text-anchor="middle">{p.label}</text>
        </g>
      {/each}
    </g>
  </svg>

  <div class="panel">
    <p class="why">A small agent is learning the way to the flag by trial and error (Q-learning). Greener squares look better to it, and arrows mark its best move.</p>
    <div class="live">
      <dl class="stats">
        <div><dt>Episode</dt><dd>{episode + 1}</dd></div>
        <div><dt>Last steps</dt><dd>{lastSteps || "-"}</dd></div>
      </dl>
      <div class="bars" role="img" aria-label="Steps taken in each of the last {recent.length} episodes">
        {#each recent as s}
          <i style="height:{Math.max(8, Math.min(100, (s / 90) * 100))}%"></i>
        {/each}
      </div>
    </div>
    <div class="row">
      {#if !reduced}
        <button type="button" class="btn" on:click={toggle} aria-pressed={paused}>{paused ? "Resume" : "Pause"}</button>
        <button type="button" class="btn" on:click={startOver}>Start over</button>
      {/if}
      <a class="more" href="/rl">RL notes</a>
    </div>
  </div>
</div>

<style>
  .town {
    position: relative;
    container-type: inline-size;
  }
  .map {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  /* Faces: the same three-way light rule as every solid. */
  path {
    stroke-width: 0.5px;
    stroke-linejoin: round;
  }
  .t,
  .r,
  .l,
  .wl {
    fill: var(--f);
    stroke: var(--f);
  }
  .t {
    --f: color-mix(in srgb, var(--c) 78%, var(--iso-sun));
  }
  .r {
    --f: var(--c);
  }
  .l {
    --f: color-mix(in srgb, var(--c) 72%, var(--iso-shade));
  }
  .wl {
    --f: var(--iso-glass);
  }
  .grid {
    fill: none;
    stroke: var(--iso-shade);
    stroke-opacity: 0.07;
    stroke-width: 1px;
  }
  .lane {
    fill: color-mix(in srgb, var(--iso-path) 70%, var(--iso-ground));
    stroke: color-mix(in srgb, var(--iso-path) 70%, var(--iso-ground));
  }
  .road {
    fill: color-mix(in srgb, var(--iso-slate) 55%, var(--iso-ink));
    stroke: color-mix(in srgb, var(--iso-slate) 55%, var(--iso-ink));
  }
  .mark {
    fill: var(--iso-sun);
    stroke: var(--iso-sun);
    opacity: 0.85;
  }
  .road-name {
    fill: var(--iso-sun);
    font: 650 13px var(--font-sans);
    font-stretch: 110%;
    letter-spacing: 0.08em;
    opacity: 0.9;
  }

  /* Links */
  .plot {
    outline: none;
    cursor: pointer;
  }
  .hit {
    fill: transparent;
    stroke: none;
  }
  .ring {
    fill: none;
    stroke: var(--fjord);
    stroke-width: 3px;
    stroke-dasharray: 7 5;
    opacity: 0;
    pointer-events: none;
  }
  .plot:focus-visible .ring {
    opacity: 1;
  }
  .lift {
    transition: transform 0.18s var(--ease-out);
  }
  .plot:hover .lift,
  .plot:focus-visible .lift {
    transform: translateY(-8px);
  }

  .sign {
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.12s;
  }
  .sign.on {
    opacity: 1;
  }
  .sign .face {
    fill: var(--surface);
    stroke: var(--ink);
    stroke-width: 1.5px;
  }
  .sign .side {
    fill: var(--iso-side);
  }
  .sign text {
    fill: var(--ink);
    font: 650 14px var(--font-sans);
    font-stretch: 105%;
  }

  /* Tram: slides down the road and fades at both ends. */
  .tram {
    animation: drive 42s linear infinite;
  }
  @keyframes drive {
    0% {
      transform: translate(0, 0);
      opacity: 0;
    }
    4% {
      opacity: 1;
    }
    96% {
      opacity: 1;
    }
    100% {
      transform: translate(-691px, 346px);
      opacity: 0;
    }
  }

  /* Entrance: buildings rise out of the board in a diagonal wave. */
  @media (prefers-reduced-motion: no-preference) {
    .enter {
      animation: rise 0.5s var(--ease-out) var(--delay) backwards;
    }
  }
  @keyframes rise {
    from {
      transform: translateY(46px);
      opacity: 0;
    }
  }
  :global(.town-idle) .tram {
    animation-play-state: paused;
  }
  @media (prefers-reduced-motion: reduce) {
    .tram {
      animation: none;
      opacity: 0;
    }
  }

  /* ── Panel ─────────────────────────────────────────────── */
  .panel {
    display: grid;
    gap: var(--s-3);
    margin-top: var(--s-4);
    padding: var(--s-4);
    background: var(--surface);
    border-radius: var(--radius-sm);
    box-shadow: 0 5px 0 var(--iso-side);
    color: var(--ink);
  }
  .why {
    margin: 0;
    color: var(--ink-2);
    font-size: 14px;
    line-height: 1.45;
  }
  .live {
    display: flex;
    align-items: flex-end;
    gap: var(--s-4);
  }
  .stats {
    display: flex;
    gap: var(--s-4);
    margin: 0;
  }
  .stats div {
    display: grid;
    gap: 2px;
  }
  .stats dt {
    color: var(--ink-3);
    font-size: 12px;
  }
  .stats dd {
    margin: 0;
    font: 600 18px var(--font-mono);
    font-variant-numeric: tabular-nums;
  }
  .bars {
    flex: 1;
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 28px;
    border-bottom: 1px solid var(--line-strong);
  }
  .bars i {
    flex: 1;
    min-height: 2px;
    max-width: 10px;
    background: var(--iso-teal);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-2);
  }
  .more {
    margin-left: auto;
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
  }

  .hero-slot {
    position: relative;
  }

  @container (min-width: 1040px) {
    .hero-slot {
      position: absolute;
      inset: 0 auto auto 0;
      z-index: 2;
      width: 100%;
      pointer-events: none;
    }
    .hero-slot :global(a),
    .hero-slot :global(button) {
      pointer-events: auto;
    }
    .panel {
      position: absolute;
      right: 0;
      bottom: 0;
      width: max(300px, 25cqw);
      margin: 0;
      padding: 12px 14px;
      gap: 8px;
    }
    .why {
      font-size: 13px;
      line-height: 1.4;
    }
  }
</style>
