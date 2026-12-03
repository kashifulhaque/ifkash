<script lang="ts">
  import Tile from "./Tile.svelte";
  import { sky, weather, scrubTo, goLive } from "./sky";
  import { water, sound } from "./ambience";

  $: s = $sky;
  $: w = $weather;
  $: c = s.city;

  function onScrub(e: Event) {
    scrubTo(Number((e.currentTarget as HTMLInputElement).value));
  }
</script>

<section class="dial" aria-label="Namma Bengaluru time and ambience controls">
  <div class="clock">
    <Tile variant={s.daylight > 0.5 ? "sun" : "moon"} size={50} />
    <div class="readout">
      <p class="time" aria-live="off">
        <span class="place">Bengaluru</span>
        <span class="digits">{s.timeText}</span>
      </p>
      <p class="phase">
        {s.phaseLabel}
        <span class="sep" aria-hidden="true">·</span>
        <span class="date">{s.dateText}</span>
        {#if !s.live}<span class="scrubbed">scrubbed</span>{/if}
      </p>
    </div>
    {#if !s.live}
      <button type="button" class="btn live" on:click={goLive}>Live</button>
    {/if}
  </div>

  <div class="slider">
    <label for="namma-time" class="sr">Time of day, scrub from midnight to midnight</label>
    <input
      id="namma-time"
      type="range"
      min="0"
      max="1440"
      step="5"
      value={Math.round(s.minutes / 5) * 5}
      on:input={onScrub}
      aria-valuetext="{s.timeText}, {s.phaseLabel}"
      style="--accent:{s.palette.accent}"
    />
    <div class="ticks" aria-hidden="true">
      <span>Midnight</span><span>Noon</span><span>Midnight</span>
    </div>
  </div>

  <div class="row">
    <button type="button" class="btn" class:on={$water} aria-pressed={$water} on:click={() => water.update((v) => !v)}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
        <path d="M2 9q2.5-3 5 0t5 0 5 0 5 0M2 15q2.5-3 5 0t5 0 5 0 5 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
      </svg>
      Ripples {$water ? "on" : "off"}
    </button>

    <button type="button" class="btn" class:on={$sound} aria-pressed={$sound} on:click={() => sound.update((v) => !v)}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false">
        <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
        {#if $sound}
          <path d="M16 9q2 3 0 6M18.5 6.5q4 5.5 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        {:else}
          <path d="M17 9l5 6M22 9l-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        {/if}
      </svg>
      Sound {$sound ? "on" : "off"}
    </button>

    {#if w}
      <span class="chip" title="Current weather in Bengaluru">{w.tempC}° {w.label}</span>
    {/if}
  </div>

  <div class="foot">
    <ul class="pills" aria-label="What the city is doing now">
      <li class="pill" class:on={c.metro}><span class="dot" aria-hidden="true"></span>{c.metro ? "Metro running" : "Metro resting"}</li>
      {#if c.rush}<li class="pill on rush"><span class="dot" aria-hidden="true"></span>Rush hour</li>{/if}
      {#if c.lit}<li class="pill on lit"><span class="dot" aria-hidden="true"></span>Vidhana Soudha lit</li>{/if}
    </ul>
    <span class="sun" title="Sunrise and sunset in Bengaluru">
      <span>Sunrise {s.sunriseText}</span>
      <span class="sep" aria-hidden="true">·</span>
      <span>Sunset {s.sunsetText}</span>
    </span>
  </div>
</section>

<style>
  .dial {
    display: grid;
    gap: 0.85rem;
    padding: 1rem 1.1rem;
    background: var(--surface);
    color: var(--ink);
    border: 1px solid var(--line);
    border-radius: 14px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .clock {
    display: flex;
    align-items: center;
    gap: 0.9rem;
  }
  .readout {
    min-width: 0;
    flex: 1;
  }
  .readout p {
    margin: 0;
  }
  .time {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .place {
    font-size: 0.85rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink-3, var(--ink-2, #5a6472));
  }
  .digits {
    font-family: var(--font-display, serif);
    font-size: clamp(1.8rem, 5vw, 2.5rem);
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .phase {
    margin-top: 0.2rem !important;
    font-size: 0.92rem;
    color: var(--ink-2, #4a5462);
  }
  .sep {
    margin: 0 0.25rem;
    opacity: 0.6;
  }
  .scrubbed {
    margin-left: 0.5rem;
    padding: 0.05rem 0.45rem;
    border: 1px solid var(--line-strong, var(--line));
    border-radius: 999px;
    font-size: 0.75rem;
  }
  .slider {
    display: grid;
    gap: 0.3rem;
  }
  input[type="range"] {
    width: 100%;
    height: 1.6rem;
    margin: 0;
    background: transparent;
    appearance: none;
    -webkit-appearance: none;
    cursor: pointer;
  }
  input[type="range"]::-webkit-slider-runnable-track {
    height: 8px;
    border-radius: 999px;
    background: linear-gradient(90deg, #0d1a3d, #f0a77a 25%, #6fb0ea 50%, #f0a77a 75%, #0d1a3d);
  }
  input[type="range"]::-moz-range-track {
    height: 8px;
    border-radius: 999px;
    background: linear-gradient(90deg, #0d1a3d, #f0a77a 25%, #6fb0ea 50%, #f0a77a 75%, #0d1a3d);
  }
  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 22px;
    height: 22px;
    margin-top: -7px;
    border-radius: 50%;
    background: #fffdf4;
    border: 3px solid var(--accent, #d9822b);
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.3);
  }
  input[type="range"]::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #fffdf4;
    border: 3px solid var(--accent, #d9822b);
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.3);
  }
  input[type="range"]:focus-visible {
    outline: 2px solid var(--fjord);
    outline-offset: 4px;
    border-radius: 6px;
  }
  .ticks {
    display: flex;
    justify-content: space-between;
    font-size: 0.72rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--ink-3, var(--ink-2, #5a6472));
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem;
  }
  .btn {
    font: inherit;
    font-size: 0.85rem;
    color: var(--ink);
    background: transparent;
    cursor: pointer;
  }
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.4rem 0.8rem;
    border: 1px solid var(--line-strong, var(--line));
    border-radius: 999px;
  }
  .btn.on {
    border-color: var(--fjord);
    color: var(--fjord);
  }
  .btn.live {
    background: var(--fjord);
    border-color: var(--fjord);
    color: var(--bg);
  }
  .btn:hover {
    background: color-mix(in srgb, var(--fjord) 12%, transparent);
  }
  .btn.live:hover {
    background: var(--fjord);
  }
  .btn:focus-visible {
    outline: 2px solid var(--fjord);
    outline-offset: 2px;
  }
  .chip {
    padding: 0.35rem 0.7rem;
    border-radius: 999px;
    font-size: 0.85rem;
    background: color-mix(in srgb, var(--fjord) 12%, transparent);
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 0.8rem;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.25rem 0.6rem;
    border: 1px solid var(--line-strong, var(--line));
    border-radius: 999px;
    font-size: 0.78rem;
    color: var(--ink-3);
  }
  .pill .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
    opacity: 0.45;
  }
  .pill.on {
    color: var(--moss);
    border-color: color-mix(in srgb, var(--moss) 45%, transparent);
    background: var(--moss-wash);
  }
  .pill.on .dot {
    opacity: 1;
  }
  .pill.rush {
    color: var(--clay);
    border-color: color-mix(in srgb, var(--clay) 45%, transparent);
    background: color-mix(in srgb, var(--clay) 10%, transparent);
  }
  .pill.lit {
    color: var(--falu);
    border-color: color-mix(in srgb, var(--falu) 45%, transparent);
    background: var(--fjord-wash);
  }
  .sun {
    margin-left: auto;
    font-size: 0.82rem;
    color: var(--ink-2, #4a5462);
    font-variant-numeric: tabular-nums;
  }

</style>
