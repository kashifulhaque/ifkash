<script lang="ts">
  /**
   * Namma shell: a glazed top bar with a tile mark, a live Bengaluru sky
   * chip, nav pills, and a temple-border footer. The bar underline is tinted by the
   * current sky accent, set as a CSS custom property because it is dynamic.
   */
  import { page } from "$app/stores";
  import { prefersReducedMotion } from "$lib/motion";
  import CommandDeck from "$lib/components/CommandDeck.svelte";
  import WeatherHeadsUp from "$lib/components/WeatherHeadsUp.svelte";
  import DesignSwitch from "$lib/components/DesignSwitch.svelte";
  import ThemeToggle from "../ThemeToggle.svelte";
  import { clock } from "../clock";
  import { navItems, isActive, owner, blurb, coordinates, footerGroups } from "../shared";
  import { sky } from "./sky";
  import Tile from "./Tile.svelte";

  /** True on routes that render without chrome (game, editor, tools). */
  export let fullWidth = false;

  $: currentPath = $page.url.pathname;

  const year = new Date().getFullYear();

  let menuOpen = false;
  let lastPath = "";
  // Close the mobile menu after navigating.
  $: if (currentPath !== lastPath) {
    lastPath = currentPath;
    menuOpen = false;
  }

  function backToTop() {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && menuOpen) menuOpen = false;
  }

  $: chipLabel = `BLR ${$sky.timeText} · ${$sky.phaseLabel}`;
</script>

<svelte:window on:keydown={onKeydown} />

{#if fullWidth}
  <slot />
{:else}
  <a class="skip" href="#main">Skip to content</a>

  <header class="bar" style:--sky-accent={$sky.palette.accent}>
    <div class="bar-in">
      <a href="/" class="brand" aria-label="{owner}, home">
        <Tile variant="flower" size={28} />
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
        <a class="chip" href="/#scene" title="See the Bengaluru sky" aria-label="Live sky: {chipLabel}">
          <span class="chip-dot" aria-hidden="true"></span>
          <span class="chip-full">{chipLabel}</span>
          <span class="chip-time" aria-hidden="true">{$sky.timeText}</span>
        </a>
        <div class="tool-set">
          <WeatherHeadsUp />
          <CommandDeck />
          <DesignSwitch />
          <ThemeToggle />
        </div>
        <button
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
    </div>
    <span class="underline" aria-hidden="true"></span>
  </header>

  <main id="main" class="main">
    <slot />
  </main>

  <footer class="foot">
    <div class="band" aria-hidden="true"></div>
    <div class="foot-in">
      <div class="foot-grid">
        <div class="foot-main">
          <p class="foot-name"><Tile variant="sun" size={24} /> {owner}</p>
          <p class="foot-line">{blurb}</p>
          <p class="foot-line small">Made in Namma Bengaluru.</p>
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
        <a class="top" href="#top" on:click|preventDefault={() => backToTop()}>Back to the lake ↑</a>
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

  /* ── Top bar ─────────────────────────────────────────────── */

  .bar {
    position: sticky;
    top: 0;
    z-index: 40;
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
  }
  .bar-in {
    display: flex;
    align-items: center;
    gap: var(--s-4);
    max-width: 1280px;
    min-height: 60px;
    margin: 0 auto;
    padding: 0 var(--gutter);
  }
  .underline {
    display: block;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--sky-accent, var(--fjord)) 20%, var(--sky-accent, var(--fjord)) 80%, transparent);
    transition: background var(--dur-slow) var(--ease);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--s-2);
    color: var(--ink);
    text-decoration: none;
    white-space: nowrap;
  }
  .brand-name {
    font-family: var(--font-display);
    font-size: 1.15rem;
    font-weight: 560;
    letter-spacing: -0.01em;
    font-variation-settings: "SOFT" 100, "WONK" 1, "opsz" 36, "wght" 560;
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
    min-height: 36px;
    padding: 0 var(--s-3);
    border-radius: var(--radius-pill);
    color: var(--ink-2);
    font-size: 14px;
    white-space: nowrap;
    font-weight: 500;
    text-decoration: none;
    transition: background var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease);
  }
  .nav a:hover {
    background: var(--hover-wash);
    color: var(--ink);
  }
  .nav a[aria-current="page"] {
    background: var(--fjord-wash);
    color: var(--fjord-strong);
    box-shadow: inset 0 0 0 1px var(--fjord);
  }

  .tools {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    margin-left: auto;
  }
  .tool-set {
    display: flex;
    align-items: center;
    gap: var(--s-1);
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    height: 30px;
    padding: 0 var(--s-3);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-pill);
    background: var(--surface);
    color: var(--ink-2);
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-variant-numeric: tabular-nums;
    text-decoration: none;
    white-space: nowrap;
    transition: border-color var(--dur-fast) var(--ease), color var(--dur-fast) var(--ease);
  }
  .chip-time {
    display: inline;
  }
  .chip-full {
    display: none;
  }
  @media (min-width: 1500px) {
    .chip-full {
      display: inline;
    }
    .chip-time {
      display: none;
    }
  }
  .chip:hover {
    border-color: var(--fjord);
    color: var(--ink);
  }
  .chip-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--sky-accent, var(--fjord));
    box-shadow: 0 0 0 1px var(--line-strong);
  }

  .menu-btn {
    display: none;
    align-items: center;
    gap: var(--s-2);
    min-height: 36px;
    padding: 0 var(--s-3);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-pill);
    background: var(--surface);
    color: var(--ink);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
  }
  .burger {
    display: block;
    width: 14px;
    height: 1.5px;
    background: currentColor;
    box-shadow: 0 5px 0 currentColor;
  }

  @media (min-width: 900px) and (max-width: 1279px) {
    .nav a {
      padding: 0 var(--s-2);
      font-size: 13px;
    }
    .bar-in {
      gap: var(--s-2);
    }
  }

  @media (max-width: 899px) {
    .bar-in {
      flex-wrap: wrap;
      row-gap: 0;
    }
    .menu-btn {
      display: inline-flex;
    }
    .nav {
      order: 10;
      flex-basis: 100%;
      display: none;
      padding: var(--s-2) 0 var(--s-4);
    }
    .nav.open {
      display: block;
    }
    .nav ul {
      flex-direction: column;
    }
    .nav a {
      width: 100%;
      min-height: 44px;
    }
  }
  @media (max-width: 480px) {
    .brand-name,
    .menu-label {
      display: none;
    }
    .bar-in,
    .tools {
      gap: var(--s-1);
    }
    .menu-btn {
      width: 36px;
      padding: 0;
      justify-content: center;
    }
    .chip {
      padding: 0 var(--s-2);
    }
  }

  /* ── Content ─────────────────────────────────────────────── */

  .main {
    max-width: 1280px;
    min-height: 60vh;
    margin: 0 auto;
    padding: 0 var(--gutter) var(--s-8);
  }

  /* ── Footer ──────────────────────────────────────────────── */

  .foot {
    color: var(--ink-2);
  }
  .band {
    height: 28px;
    border-top: 1px solid var(--line-strong);
    border-bottom: 1px solid var(--line-strong);
    background-color: var(--surface-2);
    background-image: var(--namma-ribbon);
    background-size: var(--namma-ribbon-size);
    background-position: center;
  }
  .foot-in {
    max-width: 1280px;
    margin: 0 auto;
    padding: var(--s-7) var(--gutter) var(--s-6);
  }
  .foot-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
    gap: var(--s-6) var(--s-8);
  }
  .foot-name {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    margin: 0 0 var(--s-2);
    color: var(--ink);
    font-family: var(--font-display);
    font-size: var(--text-lg);
    font-weight: 560;
    font-variation-settings: "SOFT" 100, "WONK" 1, "opsz" 48, "wght" 560;
  }
  .foot-line {
    max-width: 52ch;
    margin: 0 0 var(--s-2);
    font-size: 15px;
  }
  .foot-line.small {
    color: var(--ink-3);
    font-size: 13.5px;
    font-style: italic;
  }
  .foot-title {
    margin: 0 0 var(--s-2);
    color: var(--fjord);
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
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
    gap: var(--s-2) var(--s-5);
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
    color: var(--ink);
    text-decoration: none;
  }
  .top:hover {
    color: var(--fjord);
    text-decoration: underline;
    text-underline-offset: 4px;
  }

  @media (max-width: 720px) {
    .foot-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .underline,
    .nav a,
    .chip {
      transition: none;
    }
  }
</style>
