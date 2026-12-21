<script lang="ts">
  /**
   * Draws one building from its precomputed solids: plinth, cast shadow,
   * then each solid's faces and decals back to front. The default slot is
   * drawn on top (the RL board puts its live cells there).
   */
  import type { Built } from "./buildings";
  import type { Drawn } from "./iso";

  export let b: Built;

  const paint = (c: string) => `--c:var(--iso-${c})`;
  const cls = (s: Drawn) => (s.anim ? `s a-${s.anim}` : "s");
</script>

<g class="art">
  <g style={paint(b.plinth.c)}>
    <path class="t" d={b.plinth.t} />
    <path class="r" d={b.plinth.r} />
    <path class="l" d={b.plinth.l} />
  </g>
  {#if b.shadow}<path class="shadow" d={b.shadow} />{/if}
  {#each b.solids as s}
    <g class={cls(s)} style={paint(s.c)}>
      {#if s.t}<path class="t" d={s.t} />{/if}
      {#if s.r}<path class="r" d={s.r} />{/if}
      {#if s.l}<path class="l" d={s.l} />{/if}
      {#each s.decals as d}
        {#if d.c === "lit"}
          <path class="wl" d={d.d} />
        {:else if d.c === "dim"}
          <path class="wd" d={d.d} />
        {:else}
          <path class={d.f} style={paint(d.c)} d={d.d} />
        {/if}
      {/each}
    </g>
  {/each}
  <slot />
</g>

<style>
  /* Each face mixes the solid's paint with light or shade. */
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
  .wl {
    fill: var(--iso-glass);
    stroke: var(--iso-glass);
  }
  .wd {
    fill: color-mix(in srgb, var(--c) 45%, var(--iso-ink));
    stroke: color-mix(in srgb, var(--c) 45%, var(--iso-ink));
  }
  .shadow {
    fill: var(--iso-shadow);
    stroke: none;
  }

  /* Ambient motion. Transform and opacity only. */
  .a-pool {
    opacity: 0;
  }
  :global([data-theme="dark"]) .a-pool {
    opacity: 0.22;
  }
  .a-ember {
    opacity: 0.2;
    animation: pulse 3s ease-in-out infinite alternate;
  }
  :global([data-theme="dark"]) .a-ember {
    opacity: 0.4;
  }
  .a-bob {
    animation: bob 4.5s ease-in-out infinite alternate;
  }
  .a-smoke,
  .a-smoke2 {
    animation: smoke 4.5s linear infinite;
  }
  .a-smoke2 {
    animation-delay: -2.25s;
  }
  .a-flame,
  .a-flame2 {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    animation: flame 0.6s ease-in-out infinite alternate;
  }
  .a-flame2 {
    animation-duration: 0.43s;
  }
  @keyframes bob {
    to {
      transform: translateY(14px);
    }
  }
  @keyframes smoke {
    from {
      transform: translateY(0);
      opacity: 0.9;
    }
    to {
      transform: translateY(-26px);
      opacity: 0;
    }
  }
  @keyframes flame {
    to {
      transform: scale(0.88, 1.2);
    }
  }
  @keyframes pulse {
    to {
      opacity: 0.32;
    }
  }
  :global(.town-idle) .s {
    animation-play-state: paused;
  }
  @media (prefers-reduced-motion: reduce) {
    .s {
      animation: none;
    }
  }
</style>
