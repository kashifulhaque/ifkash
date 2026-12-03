<script context="module" lang="ts">
  let counter = 0;
</script>

<script lang="ts">
  /**
   * A Mysore-silk square: temple-red field, zari gold border with a kolam
   * dot-and-diamond frieze, and a cream medallion carrying one motif.
   */
  export let variant: "sun" | "moon" | "flower" = "flower";
  export let size = 40;

  const uid = `mt${counter++}`;
  const rays = Array.from({ length: 16 }, (_, i) => i * 22.5);
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  const inner = Array.from({ length: 8 }, (_, i) => i * 45 + 22.5);
  // Kolam dots along each edge of the frieze.
  const dots = [9, 14, 19, 24, 29, 34, 39];
</script>

<svg
  class="tile"
  width={size}
  height={size}
  viewBox="0 0 48 48"
  aria-hidden="true"
  focusable="false"
>
  <defs>
    <linearGradient id="{uid}-silk" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#9a1c2c" />
      <stop offset="1" stop-color="#5c0d1b" />
    </linearGradient>
    <linearGradient id="{uid}-zari" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f3d27a" />
      <stop offset="0.5" stop-color="#d4a23c" />
      <stop offset="1" stop-color="#a97a1f" />
    </linearGradient>
    <radialGradient id="{uid}-cream" cx="0.4" cy="0.35" r="0.8">
      <stop offset="0" stop-color="#fff8e4" />
      <stop offset="1" stop-color="#ecd9ad" />
    </radialGradient>
    <radialGradient id="{uid}-disc" cx="0.4" cy="0.35" r="0.8">
      <stop offset="0" stop-color="#ffd778" />
      <stop offset="1" stop-color="#e08a1e" />
    </radialGradient>
  </defs>

  <rect x="1" y="1" width="46" height="46" rx="5" fill="url(#{uid}-silk)" />
  <rect x="1" y="1" width="46" height="46" rx="5" fill="none" stroke="url(#{uid}-zari)" stroke-width="1.2" />
  <rect x="3.6" y="3.6" width="40.8" height="40.8" rx="2.5" fill="none" stroke="url(#{uid}-zari)" stroke-width="0.6" />

  <!-- kolam frieze: dots between the gold lines, diamonds at the corners -->
  <g fill="#f3d27a">
    {#each [0, 90, 180, 270] as r}
      <g transform="rotate({r} 24 24)">
        {#each dots as x}
          <circle cx={x} cy="6.3" r="0.7" />
        {/each}
        <path d="M6.3 3.6 L8 6.3 L6.3 9 L4.6 6.3 Z" fill="#fff0bd" />
      </g>
    {/each}
  </g>
  <rect x="9" y="9" width="30" height="30" rx="1.5" fill="none" stroke="url(#{uid}-zari)" stroke-width="0.5" />

  <!-- peacock-green ring and cream medallion -->
  <circle cx="24" cy="24" r="12.4" fill="#0f6b5c" stroke="url(#{uid}-zari)" stroke-width="0.8" />
  <circle cx="24" cy="24" r="10.4" fill="url(#{uid}-cream)" />

  <g transform="translate(24 24)">
    {#if variant === "sun"}
      <g stroke="#c4801f" stroke-width="0.9" stroke-linecap="round">
        {#each rays as a, i}
          <line x1="0" y1="-5.4" x2="0" y2={i % 2 === 0 ? -9.2 : -7.6} transform="rotate({a})" />
        {/each}
      </g>
      <circle r="4.4" fill="url(#{uid}-disc)" stroke="#9a1c2c" stroke-width="0.6" />
      <circle r="2" fill="#fff3c4" fill-opacity="0.8" />
    {:else if variant === "moon"}
      <circle r="7.6" fill="#0f6b5c" fill-opacity="0.14" />
      <path
        d="M2.2 -7 A7.2 7.2 0 1 0 6.6 3.6 A5.8 5.8 0 1 1 2.2 -7 Z"
        fill="#9a1c2c"
        stroke="#5c0d1b"
        stroke-width="0.5"
        stroke-linejoin="round"
      />
      <circle cx="5.4" cy="-4.6" r="0.9" fill="#d4a23c" />
      <circle cx="7.2" cy="-1" r="0.55" fill="#d4a23c" />
    {:else}
      <!-- jasmine-lotus kolam: two rings of petals around a gold centre -->
      <g fill="#fffaf0" stroke="#9a1c2c" stroke-width="0.5" stroke-linejoin="round">
        {#each petals as a}
          <path d="M0 -2.4 Q-3.2 -5.6 0 -9.4 Q3.2 -5.6 0 -2.4 Z" transform="rotate({a})" />
        {/each}
      </g>
      <g fill="#0f6b5c" stroke="#0f6b5c" stroke-width="0.3" stroke-linejoin="round">
        {#each inner as a}
          <path d="M0 -2.6 Q-1.6 -4.2 0 -6.2 Q1.6 -4.2 0 -2.6 Z" transform="rotate({a})" />
        {/each}
      </g>
      <circle r="2" fill="#d4a23c" stroke="#9a1c2c" stroke-width="0.5" />
      <circle r="0.7" fill="#fff8e4" />
    {/if}
  </g>
</svg>

<style>
  .tile {
    display: block;
    flex: none;
    filter: drop-shadow(0 1px 2px rgb(60 10 20 / 0.3));
  }
</style>
