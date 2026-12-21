<script lang="ts">
  /**
   * Isometric shell: a sticky top bar that reads as the front face of a slab,
   * a section building standing on the page header of index routes, and a
   * footer edged with a row of low blocks. Raised controls follow one rule:
   * hard side faces down and to the left, pressing pushes them into the board
   * (the shadow stacks are in design.css and below).
   */
  import { onMount, tick } from "svelte";
  import { page } from "$app/stores";
  import { prefersReducedMotion } from "$lib/motion";
  import CommandDeck from "$lib/components/CommandDeck.svelte";
  import WeatherHeadsUp from "$lib/components/WeatherHeadsUp.svelte";
  import DesignSwitch from "$lib/components/DesignSwitch.svelte";
  import ThemeToggle from "../ThemeToggle.svelte";
  import { clock } from "../clock";
  import { navItems, isActive, owner, blurb, coordinates, footerGroups } from "../shared";
  import Building from "./Building.svelte";
  import type { BuildingId } from "./buildings";

  /** True on routes that render without chrome (game, editor, tools). */
  export let fullWidth = false;

  /** Index routes that get a building beside the page header. */
  const figures: Record<string, BuildingId> = {
    "/work": "work",
    "/projects": "projects",
    "/rl": "rl",
    "/tools": "tools",
    "/education": "education",
    "/blog": "blog",
    "/roadmap": "roadmap",
  };

  $: currentPath = $page.url.pathname.replace(/\/$/, "") || "/";
  $: figureId = figures[currentPath];

  const year = new Date().getFullYear();

  let menuOpen = false;
  let lastPath = "";
  // Close the menu after navigating.
  $: if (currentPath !== lastPath) {
    lastPath = currentPath;
    menuOpen = false;
  }

  function backToTop() {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && menuOpen) {
      menuOpen = false;
      menuBtn?.focus();
    }
  }
  let menuBtn: HTMLButtonElement | undefined;

  // The building stands on the page header's bottom rule. The header belongs
  // to the page, so measure it and follow it as the page loads or resizes.
  let mainEl: HTMLElement | undefined;
  let figTop: number | null = null;
  let raf = 0;

  function measure() {
    raf = 0;
    const head = mainEl?.querySelector<HTMLElement>(".page-head");
    if (!mainEl || !head || !figureId) {
      figTop = null;
      return;
    }
    const m = mainEl.getBoundingClientRect();
    const h = head.getBoundingClientRect();
    // Base sits on the rule: the head's bottom edge minus its 1px border.
    figTop = Math.round(h.bottom - m.top - 1);
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(measure);
  }
  $: if (figureId !== undefined || currentPath) tick().then(schedule);

  onMount(() => {
    const mo = new MutationObserver(schedule);
    if (mainEl) mo.observe(mainEl, { childList: true, subtree: true, attributes: false });
    const ro = new ResizeObserver(schedule);
    if (mainEl) ro.observe(mainEl);
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      mo.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  });

  /* Footer edge: a row of low blocks. Each is a 2:1 box, 64px wide, with the
     same three faces as the town. Back blocks stand at row 0, front blocks
     are shifted half a tile so the row zigzags like a board edge. */
  const PERIOD = 256;
  const EDGE_H = 56;
  // Heights are at least 12 so a front block's top face stays inside the strip.
  const raw = [
    { x: 0, row: 0, h: 10, c: "--iso-slate" },
    { x: 32, row: 1, h: 14, c: "--iso-cream" },
    { x: 64, row: 0, h: 18, c: "--iso-slate" },
    { x: 96, row: 1, h: 12, c: "--iso-path" },
    { x: 128, row: 0, h: 8, c: "--iso-teal" },
    { x: 160, row: 1, h: 16, c: "--iso-slate" },
    { x: 192, row: 0, h: 14, c: "--iso-cream" },
    { x: 224, row: 1, h: 12, c: "--iso-gold" },
  ];
  // Faces run down to the bottom of the strip so the row reads as a cut edge.
  const blocks = [...raw.filter((b) => !b.row), ...raw.filter((b) => b.row)].map((b) => {
    const t = (b.row ? 36 : 20) - b.h;
    return {
      c: b.c,
      x: b.x,
      top: `${b.x + 32},${t} ${b.x + 64},${t + 16} ${b.x + 32},${t + 32} ${b.x},${t + 16}`,
      left: `${b.x},${t + 16} ${b.x + 32},${t + 32} ${b.x + 32},${EDGE_H} ${b.x},${EDGE_H}`,
      right: `${b.x + 32},${t + 32} ${b.x + 64},${t + 16} ${b.x + 64},${EDGE_H} ${b.x + 32},${EDGE_H}`,
    };
  });
  // Blocks that cross the tile edge are drawn again one period to the left.
  const wrapped = blocks.filter((b) => b.x + 64 > PERIOD);
</script>

<svelte:window on:keydown={onKeydown} />

{#if fullWidth}
  <slot />
{:else}
  <a class="skip" href="#main">Skip to content</a>

  <header class="bar">
    <div class="bar-in">
      <a href="/" class="brand" aria-label="{owner}, home">
        <svg class="cube" viewBox="0 0 22 24" width="22" height="24" aria-hidden="true" focusable="false">
          <polygon class="cube-top" points="11,1 20,6 11,11 2,6" />
          <polygon class="cube-left" points="2,6 11,11 11,23 2,18" />
          <polygon class="cube-right" points="11,11 20,6 20,18 11,23" />
        </svg>
        <span class="brand-name">{owner}</span>
      </a>

      <nav id="primary-nav" class="nav" class:open={menuOpen} aria-label="Primary">
        <ul>
          {#each navItems as item}
            <li>
              <a href={item.href} aria-current={isActive(item.href, currentPath) ? "page" : undefined}>
                {item.label}
              </a>
            </li>
          {/each}
        </ul>
      </nav>

      <div class="tools">
        <WeatherHeadsUp />
        <CommandDeck />
        <DesignSwitch />
        <ThemeToggle />
      </div>

      <button
        bind:this={menuBtn}
        class="menu-btn"
        type="button"
        aria-expanded={menuOpen}
        aria-controls="primary-nav"
        on:click={() => (menuOpen = !menuOpen)}
      >
        <span class="menu-label">{menuOpen ? "Close" : "Menu"}</span>
        <span class="burger" aria-hidden="true"></span>
      </button>
    </div>
  </header>

  <main id="main" class="main" class:has-fig={!!figureId} bind:this={mainEl}>
    {#if figureId && figTop !== null}
      <div class="fig" style:top="{figTop}px" aria-hidden="true">
        <Building id={figureId} />
      </div>
    {/if}
    <slot />
  </main>

  <footer class="foot">
    <svg class="edge" aria-hidden="true" focusable="false" width="100%" height={EDGE_H}>
      <defs>
        <pattern id="iso-edge" width={PERIOD} height={EDGE_H} patternUnits="userSpaceOnUse">
          {#each blocks as b}
            <g style:--c="var({b.c})">
              <polygon class="f-top" points={b.top} />
              <polygon class="f-left" points={b.left} />
              <polygon class="f-right" points={b.right} />
            </g>
          {/each}
          {#each wrapped as b}
            <g style:--c="var({b.c})" transform="translate({-PERIOD} 0)">
              <polygon class="f-top" points={b.top} />
              <polygon class="f-left" points={b.left} />
              <polygon class="f-right" points={b.right} />
            </g>
          {/each}
        </pattern>
      </defs>
      <rect width="100%" height={EDGE_H} fill="url(#iso-edge)" />
    </svg>

    <div class="foot-in">
      <div class="foot-grid">
        <div class="foot-main">
          <p class="foot-name">{owner}</p>
          <p class="foot-line">{blurb}</p>
        </div>

        <nav class="foot-links" aria-label="Footer">
          {#each footerGroups as group}
            <div>
              <p class="foot-title">{group.title}</p>
              <ul>
                {#each group.links as link}
                  <li>
                    {#if link.external}
                      <a href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
                    {:else}
                      <a href={link.href}>{link.label}</a>
                    {/if}
                  </li>
                {/each}
              </ul>
            </div>
          {/each}
        </nav>
      </div>

      <p class="foot-base">
        <span>© {year} {owner}</span>
        <span class="coords">
          {coordinates}{#if $clock}<span class="sep">·</span><time>{$clock} IST</time>{/if}
        </span>
        <button class="top" type="button" on:click={backToTop}>Back to top <span aria-hidden="true">↑</span></button>
      </p>
    </div>
  </footer>
{/if}

<style>
  .skip {
    position: absolute;
    top: -100px;
    left: var(--gutter);
    z-index: 100;
    padding: var(--s-2) var(--s-3);
    border-radius: var(--radius-sm);
    background: var(--ink);
    color: var(--ink-inverse);
    font-size: var(--text-sm);
  }
  .skip:focus {
    top: var(--s-2);
  }

  /* ── Top bar: the front face of a slab ───────────────────── */

  .bar {
    --ctl-h: 34px;
    --bar-h: 60px;
    position: sticky;
    top: 0;
    z-index: 40;
    background: var(--bg);
    /* A hairline on the top face, then the thin front face of the slab. */
    box-shadow:
      0 1px 0 var(--line-strong),
      0 2px 0 var(--iso-side),
      0 3px 0 var(--iso-side),
      0 4px 0 var(--iso-side-deep);
  }
  .bar-in {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--s-4);
    max-width: 1360px;
    height: var(--bar-h);
    margin: 0 auto;
    padding: 0 var(--gutter);
  }

  .brand {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 10px;
    min-height: 44px;
    color: var(--ink);
    text-decoration: none;
    white-space: nowrap;
  }
  .brand:hover {
    color: var(--ink);
  }
  .brand-name {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: 780;
    font-stretch: 112%;
    letter-spacing: -0.02em;
  }
  .cube polygon {
    stroke-width: 0.5px;
    stroke: currentColor;
    stroke-linejoin: round;
    transition: transform 60ms ease-out;
  }
  .cube-top {
    fill: color-mix(in srgb, var(--iso-coral) 78%, var(--iso-sun));
    stroke: color-mix(in srgb, var(--iso-coral) 78%, var(--iso-sun));
  }
  .cube-right {
    fill: var(--iso-coral);
    stroke: var(--iso-coral);
  }
  .cube-left {
    fill: color-mix(in srgb, var(--iso-coral) 72%, var(--iso-shade));
    stroke: color-mix(in srgb, var(--iso-coral) 72%, var(--iso-shade));
  }
  .brand:hover .cube-top {
    transform: translate(1px, -1px);
  }

  .nav {
    flex: 1;
    min-width: 0;
  }
  .nav ul {
    display: flex;
    flex-wrap: nowrap;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .nav a {
    display: inline-flex;
    align-items: center;
    height: var(--ctl-h);
    padding: 0 12px;
    border-radius: var(--radius-sm);
    color: var(--ink-2);
    font-size: 14px;
    font-weight: 560;
    white-space: nowrap;
    text-decoration: none;
    transition: color 60ms ease-out, background-color 60ms ease-out;
  }
  .nav a:hover {
    background: var(--hover-wash);
    color: var(--ink);
  }
  /* The current page is a key that has been pressed into the board. */
  .nav a[aria-current="page"] {
    background: var(--surface-2);
    color: var(--ink);
    box-shadow: inset -1px 1px 0 var(--iso-side), inset -2px 2px 0 var(--iso-side-deep);
    transform: translate(-1px, 1px);
  }

  .tools {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--s-2);
    margin-left: auto;
  }

  /* One look for every control in the bar: same height, border, radius and
     raised key. The shared components keep their own styles for Almanac;
     these descendant selectors win only inside this shell. */
  .bar .tools :global(.weather-wrap),
  .bar .tools :global(.design-switch) {
    height: var(--ctl-h);
  }
  .menu-btn,
  .bar .tools :global(.weather-trigger),
  .bar .tools :global(.deck-trigger),
  .bar .tools :global(.design-switch select),
  .bar .tools :global(.theme-toggle) {
    box-sizing: border-box;
    height: var(--ctl-h);
    min-height: var(--ctl-h);
    margin: 0;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--ink-2);
    box-shadow: -1px 1px 0 var(--iso-side), -2px 2px 0 var(--iso-side);
    transition:
      transform 60ms ease-out,
      box-shadow 60ms ease-out,
      color 60ms ease-out,
      background-color 60ms ease-out;
  }
  .menu-btn:hover,
  .bar .tools :global(.weather-trigger:hover),
  .bar .tools :global(.deck-trigger:hover),
  .bar .tools :global(.design-switch select:hover),
  .bar .tools :global(.theme-toggle:hover) {
    transform: translate(1px, -1px);
    border-color: var(--line-strong);
    background: var(--surface);
    color: var(--ink);
    box-shadow: -1px 1px 0 var(--iso-side), -2px 2px 0 var(--iso-side), -3px 3px 0 var(--iso-side);
  }
  .menu-btn:active,
  .menu-btn[aria-expanded="true"],
  .bar .tools :global(.weather-trigger:active),
  .bar .tools :global(.weather-trigger.active),
  .bar .tools :global(.deck-trigger:active),
  .bar .tools :global(.theme-toggle:active) {
    transform: translate(-2px, 2px);
    background: var(--surface-2);
    color: var(--ink);
    box-shadow: none;
  }
  .bar .tools :global(.weather-trigger),
  .bar .tools :global(.deck-trigger) {
    padding: 0 var(--s-3);
  }
  .bar .tools :global(.deck-trigger) {
    padding-right: var(--s-2);
  }
  .bar .tools :global(.theme-toggle) {
    width: var(--ctl-h);
    padding: 0;
  }
  .bar .tools :global(.design-switch select) {
    padding: 0 26px 0 var(--s-3);
  }
  .bar .tools :global(.weather-trigger),
  .bar .tools :global(.deck-trigger),
  .bar .tools :global(.design-switch select) {
    font-size: 12px;
  }
  /* The weather key shows just the temperature; the AQI is in its popover. */
  .bar .tools :global(.weather-trigger .aqi) {
    display: none;
  }

  .menu-btn {
    display: none;
    align-items: center;
    gap: var(--s-2);
    padding: 0 var(--s-3);
    font-size: 13px;
    font-weight: 560;
    cursor: pointer;
  }
  .burger {
    display: block;
    width: 14px;
    height: 1.5px;
    background: currentColor;
    box-shadow: 0 5px 0 currentColor;
    margin-bottom: 5px;
  }

  /* Narrower bars give back width in steps so the full nav always fits:
     the Search label and shortcut, then the wordmark text, then nav padding. */
  @media (max-width: 1439px) {
    .bar .tools :global(.deck-trigger) {
      justify-content: center;
      width: var(--ctl-h);
      padding: 0;
    }
    .bar .tools :global(.deck-trigger kbd),
    .bar .tools :global(.deck-trigger .trigger-label) {
      display: none;
    }
  }
  @media (min-width: 900px) and (max-width: 1279px) {
    .bar-in {
      gap: var(--s-3);
    }
    .nav a {
      padding: 0 8px;
      font-size: 13px;
    }
  }
  @media (min-width: 900px) and (max-width: 1139px) {
    .brand-name {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
    }
  }

  /* Below 900px the nav is a panel that unfolds from under the bar. */
  @media (max-width: 899px) {
    .menu-btn {
      display: inline-flex;
    }
    .tools {
      margin-left: auto;
    }
    .nav {
      position: absolute;
      top: 100%;
      right: var(--gutter);
      left: var(--gutter);
      z-index: 5;
      display: none;
      flex: none;
      margin-top: 8px;
      padding: var(--s-2);
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-sm);
      background: var(--surface);
      box-shadow: -1px 1px 0 var(--iso-side), -2px 2px 0 var(--iso-side), -3px 3px 0 var(--iso-side), -4px 4px 0 var(--iso-side-deep);
    }
    .nav.open {
      display: block;
    }
    .nav ul {
      flex-direction: column;
    }
    .nav a {
      width: 100%;
      height: 44px;
      font-size: 15px;
    }
  }

  /* Phones: wordmark and Menu on row one, tools on row two. */
  @media (max-width: 639px) {
    .bar {
      --bar-h: 100px;
    }
    .bar-in {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows: 52px 44px;
      align-items: center;
      gap: 0 var(--s-3);
    }
    .brand {
      grid-column: 1;
      grid-row: 1;
    }
    .menu-btn {
      grid-column: 2;
      grid-row: 1;
    }
    .tools {
      grid-column: 1 / -1;
      grid-row: 2;
      margin-left: 0;
      justify-content: flex-start;
      padding-bottom: 4px;
    }
  }
  @media (max-width: 359px) {
    .bar .tools {
      gap: 6px;
    }
    .bar .tools :global(.design-switch select) {
      padding-left: var(--s-2);
    }
  }

  /* ── Content ─────────────────────────────────────────────── */

  .main {
    position: relative;
    max-width: 1360px;
    min-height: 60vh;
    margin: 0 auto;
    padding: 0 var(--gutter) var(--s-8);
  }

  /* The building rests on the page header's rule, right-aligned in the
     content column. Measured in script; hidden below 1000px. */
  .fig {
    position: absolute;
    right: var(--gutter);
    z-index: 1;
    display: none;
    width: 240px;
    transform: translateY(-100%);
    pointer-events: none;
  }
  @media (min-width: 1000px) {
    .fig {
      display: block;
    }
  }
  @media (min-width: 1200px) {
    .fig {
      width: 260px;
    }
  }

  /* ── Footer ──────────────────────────────────────────────── */

  .foot {
    color: var(--ink-2);
  }
  .edge {
    display: block;
    width: 100%;
    height: 56px;
  }
  .edge :global(.f-top) {
    fill: color-mix(in srgb, var(--c) 78%, var(--iso-sun));
    stroke: color-mix(in srgb, var(--c) 78%, var(--iso-sun));
    stroke-width: 0.5px;
  }
  .edge :global(.f-right) {
    fill: var(--c);
    stroke: var(--c);
    stroke-width: 0.5px;
  }
  .edge :global(.f-left) {
    fill: color-mix(in srgb, var(--c) 72%, var(--iso-shade));
    stroke: color-mix(in srgb, var(--c) 72%, var(--iso-shade));
    stroke-width: 0.5px;
  }
  .foot-in {
    max-width: 1360px;
    margin: 0 auto;
    padding: var(--s-6) var(--gutter) var(--s-6);
  }
  .foot-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: var(--s-6) var(--s-8);
  }
  .foot-name {
    margin: 0 0 var(--s-2);
    color: var(--ink);
    font-family: var(--font-display);
    font-size: var(--text-lg);
    font-weight: 780;
    font-stretch: 112%;
    letter-spacing: -0.02em;
  }
  .foot-line {
    max-width: 52ch;
    margin: 0 0 var(--s-2);
    font-size: 15px;
  }
  .foot-title {
    margin: 0 0 var(--s-2);
    color: var(--ink-3);
    font-size: 13px;
    font-weight: 600;
  }
  .foot-links {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--s-5);
  }
  .foot-links ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .foot-links li + li {
    margin-top: var(--s-2);
  }
  .foot-links a {
    color: var(--ink);
    font-size: 15px;
    text-decoration: none;
  }
  .foot-links a:hover {
    color: var(--fjord);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .foot-base {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--s-3) var(--s-5);
    margin: var(--s-6) 0 0;
    padding-top: var(--s-4);
    border-top: 1px solid var(--line);
    color: var(--ink-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    font-variant-numeric: tabular-nums;
  }
  .sep {
    margin: 0 0.5em;
  }
  .top {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    margin-right: 2px;
    padding: 0 var(--s-3);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 560;
    cursor: pointer;
    box-shadow: -1px 1px 0 var(--iso-side), -2px 2px 0 var(--iso-side);
    transition: transform 60ms ease-out, box-shadow 60ms ease-out;
  }
  .top:hover {
    transform: translate(1px, -1px);
    box-shadow: -1px 1px 0 var(--iso-side), -2px 2px 0 var(--iso-side), -3px 3px 0 var(--iso-side);
  }
  .top:active {
    transform: translate(-2px, 2px);
    box-shadow: none;
  }

  @media (max-width: 720px) {
    .foot-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .nav a,
    .menu-btn,
    .top,
    .cube polygon {
      transition: none;
    }
  }
</style>
