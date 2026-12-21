<script lang="ts">
  /**
   * One building on its own plinth, as a tightly cropped, decorative SVG that
   * fills its container's width. Every plot shares the same footprint
   * width and bottom edge, so a row of them stands on one base line.
   */
  import Art from "./Art.svelte";
  import { BUILT, type BuildingId } from "./buildings";
  import Gridboard from "./Gridboard.svelte";
  import { Gridworld } from "./gridworld";
  import { viewOf, type GridView } from "./gridview";
  import { proj } from "./iso";

  export let id: BuildingId;

  const b = BUILT[id];
  // Plots that are shallower than 5 tiles are centred on the 5x5 tile.
  const [sx, sy] = proj((5 - b.w) / 2, (5 - b.d) / 2);
  const top = Math.floor(b.top + sy - 14);
  const H = 170 - top;

  // A trained board for the RL picture, so it looks learned without moving.
  let still: GridView | undefined;
  if (id === "rl") {
    const gw = new Gridworld(7);
    gw.train(160);
    still = viewOf(gw, 0);
  }
</script>

<svg class="fig" viewBox="-172 {top} 344 {H}" width="100%" style="aspect-ratio:344/{H};display:block;overflow:visible" aria-hidden="true" focusable="false">
  <g transform="translate({sx} {sy})">
    <Art {b}>
      {#if id === "rl" && still}<Gridboard view={still} hop={false} />{/if}
    </Art>
  </g>
</svg>

<style>
  /* Standalone figures hold still, and move only while their link is hovered
     or focused. The town has a Pause button; these don't need one. */
  .fig :global(.s) {
    animation-play-state: paused;
  }
  :global(a:hover) .fig :global(.s),
  :global(a:focus-visible) .fig :global(.s) {
    animation-play-state: running;
  }
</style>
