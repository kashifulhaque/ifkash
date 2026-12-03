<script lang="ts">
  /**
   * Namma home: a live Bengaluru skyline over a lake, then a row with a
   * greeting that follows the sky beside the time dial, a short intro with
   * fact tiles, numbered replay tiles for the site index, a postcard from
   * Bengaluru, and a contact strip.
   */
  import { onMount } from "svelte";
  import { reveal, magnetic } from "$lib/motion";
  import { readRelicBadge, type RelicBadge } from "../relics";
  import { blurb, facts, footerGroups, indexRows, owner, resumeUrl } from "../shared";
  import { sky, weather, type Phase } from "./sky";
  import Scene from "./Scene.svelte";
  import TimeDial from "./TimeDial.svelte";
  import Tile from "./Tile.svelte";

  const greetings: Record<Phase, string> = {
    night: "Burning the midnight oil",
    dawn: "Filter coffee hour",
    sunrise: "Sunrise over the lake",
    morning: "Good morning from Namma Bengaluru",
    noon: "Good day from Namma Bengaluru",
    afternoon: "Good afternoon from Namma Bengaluru",
    golden: "Golden hour over the lake",
    dusk: "Dusk settles on the Garden City",
    evening: "Good evening from Namma Bengaluru",
  };

  $: headline =
    $sky.city.rush && ["afternoon", "golden", "dusk", "evening"].includes($sky.phase)
      ? "Stuck in Silk Board traffic?"
      : $sky.city.rush && $sky.phase === "morning"
        ? "Dodging the ORR jam"
        : greetings[$sky.phase];

  const factIcons = ["sun", "moon", "flower", "sun"] as const;
  const contact = [
    ...(footerGroups.find((g) => g.title === "Elsewhere")?.links ?? []),
    { href: resumeUrl, label: "Résumé", external: false },
  ];

  let badge: RelicBadge | null = null;
  onMount(() => {
    badge = readRelicBadge();
  });

  $: cityLine = $sky.city.lit
    ? "Vidhana Soudha is lit tonight."
    : $sky.city.metro
      ? "Namma Metro's purple line is running."
      : "Metro's asleep till 5am.";
  $: wx = $weather ? `${Math.round($weather.tempC)}° · ${$weather.label}` : null;
</script>

<section
  id="scene"
  class="scene"
  aria-labelledby="hero-h"
  style="--sky-accent: {$sky.palette.accent}; --sky-ink: {$sky.palette.ink}; --sky-glow: {$sky.palette.glow};"
>
  <div class="scene-art">
    <Scene />
  </div>

  <div class="lower">
    <div class="greet">
      <p class="eyebrow">{$sky.timeText} · {$sky.phaseLabel}</p>
      <h1 id="hero-h" class="display">{headline}</h1>
      <p class="who"><span class="name">{owner}</span> <span class="blurb">{blurb}</span></p>
      <a class="skip" href="#intro">Meet Kashif <span aria-hidden="true">↓</span></a>
    </div>

    <div class="dial">
      <TimeDial />
    </div>
  </div>
</section>

<section id="intro" class="intro" aria-labelledby="intro-h">
  <div use:reveal>
    <p class="kicker">About</p>
    <h2 id="intro-h" class="display">I teach language models to think, then make them fast.</h2>
    <p class="lede">{blurb}</p>
    <div class="actions">
      <a href={resumeUrl} class="btn btn-primary" use:magnetic>Read résumé</a>
      <a href="/game" class="btn" use:magnetic>Play Cinderheart</a>
    </div>
  </div>

  <ul class="facts" use:reveal={{ children: "li", gap: 70 }}>
    {#each facts as f, i}
      <li class="glaze">
        <span class="fact-icon"><Tile variant={factIcons[i % factIcons.length]} size={40} /></span>
        <span class="fact-k">{f.k}</span>
        <span class="fact-v">{f.v}</span>
      </li>
    {/each}
  </ul>
</section>

<section class="index" aria-labelledby="index-h">
  <header class="sec-head">
    <h2 id="index-h" class="display">Replay tiles</h2>
    <p class="sec-note">Pick one to go through</p>
  </header>

  <ol class="tiles" use:reveal={{ children: "li", gap: 50 }}>
    {#each indexRows as row}
      <li>
        <a class="rtile glaze" href={row.href}>
          <span class="r-n">{row.n}</span>
          <span class="r-name">{row.name}</span>
          <span class="r-desc">{row.desc}</span>
          <span class="r-arrow" aria-hidden="true">→</span>
        </a>
      </li>
    {/each}
  </ol>

  {#if badge}
    <p class="relics">
      <span aria-hidden="true">✦</span>
      <a href={badge.href}>{badge.text}</a>
      <span class="relics-sub">Relics from the portfolio, found in Cinderheart.</span>
    </p>
  {/if}
</section>

<section class="mail" aria-labelledby="mail-h">
  <h2 id="mail-h" class="sr-only">Postcard from Bengaluru</h2>
  <article class="postcard" use:reveal>
    <div class="pc-message">
      <p class="kicker">Greetings from Bengaluru</p>
      <p class="pc-big display">{$sky.dateText}</p>
      <p class="pc-line">
        It is <strong>{$sky.timeText}</strong> in Bengaluru, {$sky.phaseLabel.toLowerCase()}.
        {#if wx}Outside: {wx}.{/if}
      </p>
      <p class="pc-line">{cityLine}</p>
      <p class="pc-sign">Wish you were here, <em>Kashif</em></p>
    </div>

    <div class="pc-side">
      <div class="stamp" aria-hidden="true">
        <Tile variant={$sky.daylight > 0.25 ? "sun" : "moon"} size={56} />
      </div>
      <dl class="pc-facts">
        <div><dt>Sunrise</dt><dd>{$sky.sunriseText}</dd></div>
        <div><dt>Sunset</dt><dd>{$sky.sunsetText}</dd></div>
        <div><dt>Moon</dt><dd>{$sky.moon.name}</dd></div>
        {#if wx}<div><dt>Weather</dt><dd>{wx}</dd></div>{/if}
      </dl>
    </div>
  </article>
</section>

<section class="contact" aria-labelledby="contact-h">
  <div use:reveal>
    <h2 id="contact-h" class="display">Say hello</h2>
    <ul class="links">
      {#each contact as l}
        <li>
          <a
            class="btn"
            href={l.href}
            target={l.external ? "_blank" : undefined}
            rel={l.external ? "noopener noreferrer" : undefined}>{l.label}</a
          >
        </li>
      {/each}
    </ul>
    <a class="back" href="#scene">Back to the lake <span aria-hidden="true">↑</span></a>
  </div>
</section>

<style>
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .display {
    font-family: var(--font-display);
    font-weight: 350;
    letter-spacing: -0.03em;
    line-height: 1.02;
    text-wrap: balance;
    margin: 0;
  }
  .kicker,
  .eyebrow,
  .sec-note {
    margin: 0;
    color: var(--ink-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  /* Soft paper surface shared by tiles. */
  .glaze {
    background: linear-gradient(160deg, var(--surface), var(--surface-2));
    border: 1px solid var(--line);
    border-radius: var(--radius-md);
    box-shadow: inset 0 1px 0 var(--surface), 0 1px 2px var(--hover-wash);
  }

  /* ── Hero ───────────────────────────────────────────────── */
  .scene {
    position: relative;
    display: grid;
    gap: var(--s-5);
    padding: 0 0 var(--s-6);
    scroll-margin-top: var(--s-8);
  }
  .scene-art {
    position: relative;
    min-height: 56vw;
    max-height: 70vh;
    overflow: hidden;
    border-radius: var(--radius-md);
  }
  .scene-art :global(> *) {
    width: 100%;
  }
  .lower {
    display: grid;
    gap: var(--s-5);
    align-items: start;
  }
  .greet {
    display: grid;
    gap: var(--s-3);
    justify-items: start;
  }
  .greet .display {
    font-size: var(--text-3xl);
    max-width: 16ch;
  }
  .who {
    max-width: 52ch;
    margin: 0;
    color: var(--ink-2);
    font-size: var(--text-md);
    line-height: 1.5;
  }
  .name {
    color: var(--ink);
    font-weight: 600;
  }
  .skip {
    display: inline-flex;
    gap: var(--s-2);
    align-items: center;
    padding: var(--s-2) var(--s-4);
    border: 1px solid var(--sky-accent, var(--fjord));
    border-radius: var(--radius-pill);
    color: var(--ink);
    text-decoration: none;
    transition: background var(--dur-fast), transform var(--dur) var(--ease);
  }
  .skip:hover {
    background: var(--fjord-wash);
    transform: translateY(2px);
  }

  @media (min-width: 900px) {
    .scene-art {
      min-height: 0;
      height: min(78vh, 720px);
      max-height: none;
    }
    .lower {
      grid-template-columns: minmax(0, 1fr) minmax(420px, 520px);
      gap: var(--s-7);
      padding-top: var(--s-3);
    }
  }

  /* ── Intro ──────────────────────────────────────────────── */
  .intro {
    display: grid;
    gap: var(--s-7);
    padding: var(--s-9) 0 var(--s-8);
    scroll-margin-top: var(--s-8);
  }
  .intro h2 {
    margin-top: var(--s-3);
    font-size: var(--text-3xl);
    max-width: 18ch;
  }
  .lede {
    max-width: 52ch;
    margin: var(--s-5) 0 0;
    color: var(--ink-2);
    font-size: var(--text-md);
    line-height: 1.6;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    margin-top: var(--s-5);
  }
  .facts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: var(--s-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .facts li {
    display: grid;
    gap: 2px;
    padding: var(--s-4);
  }
  .fact-icon {
    margin-bottom: var(--s-2);
  }
  .fact-k {
    color: var(--ink-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .fact-v {
    color: var(--ink);
    font-family: var(--font-display);
    font-size: var(--text-lg);
  }

  /* ── Index ──────────────────────────────────────────────── */
  .index {
    padding: var(--s-7) 0;
  }
  .sec-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-2) var(--s-4);
    margin-bottom: var(--s-5);
  }
  .sec-head .display {
    font-size: var(--text-2xl);
  }
  .tiles {
    display: grid;
    gap: var(--s-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rtile {
    display: grid;
    grid-template-columns: auto 1fr auto;
    grid-template-areas: "n name arrow" "n desc arrow";
    align-items: center;
    column-gap: var(--s-4);
    height: 100%;
    padding: var(--s-4);
    color: var(--ink);
    text-decoration: none;
    transition:
      transform var(--dur) var(--ease),
      border-color var(--dur-fast),
      box-shadow var(--dur) var(--ease);
  }
  .rtile:hover {
    transform: translateY(-3px);
    border-color: var(--fjord);
    box-shadow: 0 8px 18px var(--press-wash);
  }
  .r-n {
    grid-area: n;
    color: var(--fjord);
    font-family: var(--font-mono);
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
  }
  .r-name {
    grid-area: name;
    font-family: var(--font-display);
    font-size: var(--text-lg);
  }
  .r-desc {
    grid-area: desc;
    color: var(--ink-3);
    font-size: var(--text-sm);
  }
  .r-arrow {
    grid-area: arrow;
    color: var(--ink-3);
    transition: transform var(--dur) var(--ease), color var(--dur-fast);
  }
  .rtile:hover .r-arrow {
    color: var(--fjord);
    transform: translateX(4px);
  }
  @media (min-width: 720px) {
    .tiles {
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    }
    .rtile {
      grid-template-columns: 1fr auto;
      grid-template-areas: "n arrow" "name name" "desc desc";
      row-gap: var(--s-1);
      min-height: 140px;
      align-content: space-between;
    }
  }

  .relics {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    align-items: baseline;
    margin: var(--s-5) 0 0;
    color: var(--fjord);
  }
  .relics a {
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .relics-sub {
    color: var(--ink-3);
    font-size: var(--text-sm);
    font-style: italic;
  }

  /* ── Postcard ───────────────────────────────────────────── */
  .mail {
    padding: var(--s-7) 0;
  }
  .postcard {
    display: grid;
    gap: var(--s-5);
    padding: var(--s-5);
    background: var(--surface);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-sm);
    box-shadow: 0 10px 24px var(--press-wash);
    /* Airmail edge. */
    outline: 2px dashed var(--line);
    outline-offset: -10px;
  }
  .pc-message {
    display: grid;
    gap: var(--s-3);
    align-content: start;
  }
  .pc-big {
    font-size: var(--text-2xl);
  }
  .pc-line {
    max-width: 46ch;
    margin: 0;
    color: var(--ink-2);
    line-height: 1.55;
  }
  .pc-sign {
    margin: var(--s-2) 0 0;
    color: var(--ink);
    font-family: var(--font-display);
    font-size: var(--text-md);
  }
  .pc-side {
    display: grid;
    gap: var(--s-4);
    justify-items: start;
    padding-top: var(--s-4);
    border-top: 1px solid var(--line);
  }
  .stamp {
    padding: var(--s-2);
    background: var(--bg);
    border: 2px dashed var(--sky-accent, var(--line-strong));
    border-radius: var(--radius-xs);
    transform: rotate(3deg);
  }
  .pc-facts {
    display: grid;
    gap: var(--s-2);
    width: 100%;
    margin: 0;
  }
  .pc-facts div {
    display: flex;
    justify-content: space-between;
    gap: var(--s-4);
    padding-bottom: var(--s-1);
    border-bottom: 1px dotted var(--line-strong);
  }
  .pc-facts dt {
    color: var(--ink-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
  .pc-facts dd {
    margin: 0;
    color: var(--ink);
    font-size: var(--text-sm);
    text-align: right;
  }
  @media (min-width: 760px) {
    .postcard {
      grid-template-columns: 1.4fr 1fr;
      padding: var(--s-6);
    }
    .pc-side {
      padding: 0 0 0 var(--s-5);
      border-top: 0;
      border-left: 1px solid var(--line-strong);
      justify-items: end;
    }
  }

  /* ── Contact ────────────────────────────────────────────── */
  .contact {
    padding: var(--s-8) 0 var(--s-6);
  }
  .contact h2 {
    font-size: var(--text-2xl);
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    margin: var(--s-5) 0;
    padding: 0;
    list-style: none;
  }
  .back {
    color: var(--ink-3);
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  @media (prefers-reduced-motion: reduce) {
    .rtile,
    .r-arrow,
    .skip {
      transition: none;
    }
    .rtile:hover,
    .skip:hover {
      transform: none;
    }
  }
</style>
