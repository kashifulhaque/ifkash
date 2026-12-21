<script lang="ts">
  /**
   * The 6x6 gridworld lying on the RL board. Cells are tinted by how good
   * the agent thinks they are, arrows show its greedy move, and the agent
   * is a small coral cube that hops from cell to cell.
   */
  import Art from "./Art.svelte";
  import { ARROW_PATHS, AGENT_DRAW, CELL_PATHS, PIT_PATH, cellOrigin, flagDraw, wallDraw, type GridView } from "./gridview";
  import type { Drawn } from "./iso";

  export let view: GridView;
  /** Hop between cells. Off for reduced motion and the static picture. */
  export let hop = true;

  const paint = (c: string) => `--c:var(--iso-${c})`;
  $: flag = flagDraw(view.goal);
  $: [ax, ay] = cellOrigin(view.agent);
  $: walls = view.walls.map(wallDraw);
  $: drawn = [...walls, ...flag] as Drawn[];
</script>

<g class="board">
  {#each CELL_PATHS as d, i}
    {#if !view.walls.includes(i)}
      <path class="cell" {d} style="--p:{view.tint[i]}%" />
    {/if}
  {/each}
  <path class="pit" d={PIT_PATH(view.pit)} />
  {#each view.best as a, i}
    {#if a >= 0}<path class="arrow" d={ARROW_PATHS[i][a]} />{/if}
  {/each}
  {#each drawn as s}
    <g style={paint(s.c)}>
      <path class="t" d={s.t} />
      <path class="r" d={s.r} />
      <path class="l" d={s.l} />
    </g>
  {/each}
  <g class="agent" class:still={!hop} style="transform:translate({ax}px,{ay}px)">
    {#key view.n}
      <g class="hop" class:still={!hop} style={paint("coral")}>
        <path class="t" d={AGENT_DRAW.t} />
        <path class="r" d={AGENT_DRAW.r} />
        <path class="l" d={AGENT_DRAW.l} />
      </g>
    {/key}
  </g>
</g>

<style>
  path {
    stroke-width: 0.5px;
    stroke-linejoin: round;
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
  .cell {
    --f: color-mix(in srgb, var(--iso-cream), var(--iso-teal) var(--p));
  }
  .pit {
    --f: var(--iso-ink);
  }
  .arrow {
    --f: var(--iso-ink);
    opacity: 0.8;
  }
  .agent {
    transition: transform 0.17s linear;
  }
  .agent.still {
    transition: none;
  }
  .hop {
    animation: hop 0.17s ease-out;
  }
  .hop.still {
    animation: none;
  }
  @keyframes hop {
    50% {
      transform: translateY(-9px);
    }
  }
  :global(.town-idle) .hop {
    animation-play-state: paused;
  }
</style>
