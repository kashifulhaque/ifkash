<script lang="ts">
  /**
   * Isometric home: the town is the hero and the navigation. Below it the
   * same eight buildings stand on a shared base line as a plain directory,
   * then the facts on a raised slab.
   */
  import { onMount } from "svelte";
  import { readRelicBadge } from "../relics";
  import { facts, indexRows, resumeUrl } from "../shared";
  import Building from "./Building.svelte";
  import type { BuildingId } from "./buildings";
  import World from "./World.svelte";

  const idOf = (href: string) => href.slice(1) as BuildingId;

  let badge: { text: string; href: string } | null = null;
  onMount(() => (badge = readRelicBadge()));
</script>

<World>
  <div slot="hero" class="intro">
    <h1>Kashiful Haque<a href="/fitness" class="period" aria-label="Fitness dashboard">.</a></h1>
    <p class="lede">
      I build pre-training and post-training systems for large language models, reinforcement learning pipelines,
      and high-performance inference software in C++ and Rust.
    </p>
    <div class="actions">
      <a href={resumeUrl} class="btn btn-primary">Read résumé</a>
      <a href="/game" class="btn">Play Cinderheart</a>
    </div>
  </div>
</World>

<section class="dir" aria-labelledby="dir-h">
  <h2 id="dir-h">Directory</h2>
  <ol>
    {#each indexRows as row}
      <li>
        <a href={row.href}>
          <span class="pic"><Building id={idOf(row.href)} /></span>
          <span class="txt">
            <span class="name">{row.name}</span>
            <span class="desc">{row.desc}</span>
          </span>
        </a>
      </li>
    {/each}
  </ol>
</section>

<section class="facts" aria-label="At a glance">
  <dl class="slab">
    {#each facts as f}
      <div>
        <dt>{f.k}</dt>
        <dd>{f.v}</dd>
      </div>
    {/each}
  </dl>
  {#if badge}
    <p class="relics"><a href={badge.href}>{badge.text}</a> <span>in Cinderheart, the game on this site.</span></p>
  {/if}
</section>

<style>
  .intro {
    padding-top: var(--s-5);
  }
  h1 {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(2.6rem, 11vw, 4.2rem);
    font-weight: 750;
    font-stretch: 115%;
    line-height: 1;
    letter-spacing: -0.02em;
    text-wrap: balance;
  }
  .period {
    color: var(--falu);
    text-decoration: none;
  }
  .lede {
    margin: var(--s-4) 0 0;
    max-width: 40ch;
    color: var(--ink-2);
    font-size: 1.0625rem;
    line-height: 1.5;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    margin: var(--s-4) 0 var(--s-5);
  }

  @container (min-width: 1040px) {
    .intro {
      padding-top: var(--s-6);
    }
    h1 {
      font-size: max(2.4rem, 5cqw);
    }
    .lede {
      max-width: 29cqw;
      font-size: max(15px, 1.3cqw);
    }
    .actions {
      margin: var(--s-4) 0 0;
    }
  }

  /* ── Directory ─────────────────────────────────────────── */
  .dir {
    margin-top: var(--s-8);
  }
  .dir h2 {
    margin: 0 0 var(--s-5);
    font-size: var(--text-xl);
    font-weight: 750;
    font-stretch: 112%;
    letter-spacing: -0.02em;
  }
  ol {
    display: grid;
    grid-template-columns: 1fr;
    gap: var(--s-3) var(--s-5);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .dir a {
    display: grid;
    grid-template-columns: minmax(96px, 36%) 1fr;
    align-items: end;
    gap: var(--s-4);
    color: var(--ink);
    text-decoration: none;
  }
  .pic {
    display: flex;
    align-items: flex-end;
    aspect-ratio: 344 / 320;
  }
  .pic :global(svg) {
    transition: transform 0.18s var(--ease-out);
  }
  .dir a:hover .pic :global(svg),
  .dir a:focus-visible .pic :global(svg) {
    transform: translateY(-8px);
  }
  .txt {
    display: grid;
    gap: 2px;
    padding-bottom: var(--s-3);
  }
  .name {
    font-size: 1.25rem;
    font-weight: 700;
    font-stretch: 110%;
    letter-spacing: -0.01em;
  }
  .dir a:hover .name {
    color: var(--fjord);
  }
  .desc {
    color: var(--ink-2);
    font-size: 0.9375rem;
    line-height: 1.4;
  }
  @media (min-width: 600px) {
    ol {
      grid-template-columns: repeat(2, 1fr);
      gap: var(--s-6) var(--s-5);
    }
    .dir a {
      grid-template-columns: 1fr;
      align-items: stretch;
      gap: 0;
    }
    .txt {
      padding: var(--s-2) 0 0;
    }
  }
  @media (min-width: 1100px) {
    ol {
      grid-template-columns: repeat(4, 1fr);
    }
  }

  /* ── Facts ─────────────────────────────────────────────── */
  .facts {
    margin: var(--s-8) 0 var(--s-5);
  }
  .slab {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--s-3) var(--s-4);
    margin: 0;
    padding: var(--s-4) var(--s-5);
    background: var(--surface);
    border-radius: var(--radius-sm);
    box-shadow: 0 6px 0 var(--iso-side);
  }
  .slab div {
    display: grid;
    gap: 2px;
  }
  dt {
    color: var(--ink-3);
    font-size: 0.8125rem;
  }
  dd {
    margin: 0;
    font-weight: 650;
  }
  @media (min-width: 800px) {
    .slab {
      grid-template-columns: repeat(4, auto);
      justify-content: space-between;
    }
  }
  .relics {
    margin: var(--s-5) 0 0;
    color: var(--ink-2);
    font-size: 0.9375rem;
  }
  .relics a {
    font-family: var(--font-mono);
    font-size: 0.875rem;
  }
</style>
