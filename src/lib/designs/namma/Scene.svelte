<script context="module" lang="ts">
  let counter = 0;

  // Scene space is 1600 wide and 960 tall. GL is the far-bank ground line the city
  // stands on, RT..RB is the shore road, WT is where the lake begins.
  const GL = 622;
  const RT = 618;
  const RB = 650;
  const WT = RB;
  const BASE = GL + 4;

  function rng(seed: number) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  interface Bld {
    x: number;
    w: number;
    h: number;
    top: number;
  }

  interface Zone {
    x0: number;
    x1: number;
    hmin: number;
    hmax: number;
    seed: number;
    wmin?: number;
    wmax?: number;
  }

  function genRow(z: Zone): Bld[] {
    const r = rng(z.seed);
    const out: Bld[] = [];
    let x = z.x0;
    const wmin = z.wmin ?? 28;
    const wmax = z.wmax ?? 64;
    while (x < z.x1) {
      const w = wmin + r() * (wmax - wmin);
      const h = z.hmin + r() * (z.hmax - z.hmin);
      out.push({ x, w, h, top: Math.floor(r() * 7) });
      x += w * (0.7 + r() * 0.45);
    }
    return out;
  }

  function bpath(b: Bld): string {
    const { x, w, h, top } = b;
    const y = BASE - h;
    switch (top) {
      case 1: // stepped crown
        return `M${x} ${BASE}V${y + 20}H${x + w * 0.16}V${y}H${x + w * 0.84}V${y + 20}H${x + w}V${BASE}Z`;
      case 2: // slanted glass top
        return `M${x} ${BASE}V${y + 18}L${x + w} ${y}V${BASE}Z`;
      case 3: // antenna
        return `M${x} ${BASE}V${y}H${x + w}V${BASE}ZM${x + w / 2 - 1} ${y}V${y - 24}h2V${y}Z`;
      case 4: // pitched
        return `M${x} ${BASE}V${y + 14}L${x + w / 2} ${y - 12}L${x + w} ${y + 14}V${BASE}Z`;
      case 5: // rounded
        return `M${x} ${BASE}V${y + w * 0.3}Q${x + w / 2} ${y - w * 0.22} ${x + w} ${y + w * 0.3}V${BASE}Z`;
      case 6: // rooftop plant
        return `M${x} ${BASE}V${y}H${x + w}V${BASE}ZM${x + w * 0.2} ${y}V${y - 10}H${x + w * 0.6}V${y}Z`;
      default:
        return `M${x} ${BASE}V${y}H${x + w}V${BASE}Z`;
    }
  }

  // The tall blocks keep clear of the landmarks and leave low skyline at both
  // ends so the rising and setting sun has somewhere to be seen.
  const farB = [
    ...genRow({ x0: -20, x1: 300, hmin: 24, hmax: 56, seed: 11, wmin: 40, wmax: 90 }),
    ...genRow({ x0: 300, x1: 480, hmin: 50, hmax: 100, seed: 12 }),
    ...genRow({ x0: 480, x1: 700, hmin: 90, hmax: 190, seed: 16 }),
    ...genRow({ x0: 700, x1: 1020, hmin: 70, hmax: 120, seed: 13 }),
    ...genRow({ x0: 1020, x1: 1360, hmin: 60, hmax: 130, seed: 14 }),
    ...genRow({ x0: 1360, x1: 1640, hmin: 22, hmax: 50, seed: 15, wmin: 40, wmax: 90 }),
  ];
  const midB = [
    ...genRow({ x0: 0, x1: 240, hmin: 36, hmax: 74, seed: 21, wmin: 36, wmax: 80 }),
    ...genRow({ x0: 240, x1: 470, hmin: 50, hmax: 110, seed: 27 }),
    ...genRow({ x0: 470, x1: 650, hmin: 120, hmax: 270, seed: 22 }),
    ...genRow({ x0: 650, x1: 1030, hmin: 40, hmax: 90, seed: 23 }),
    ...genRow({ x0: 1030, x1: 1200, hmin: 80, hmax: 150, seed: 24 }),
    ...genRow({ x0: 1200, x1: 1360, hmin: 44, hmax: 84, seed: 25 }),
    ...genRow({ x0: 1360, x1: 1640, hmin: 20, hmax: 40, seed: 26, wmin: 40, wmax: 90 }),
  ];
  const FAR_D = farB.map(bpath).join("");
  const MID_D = midB.map(bpath).join("");

  // Windows are bucketed by when they switch on, so a few paths fade in together.
  const WIN: string[] = ["", "", "", "", ""];
  {
    const r = rng(77);
    for (const b of midB) {
      const cols = Math.floor((b.w - 6) / 8);
      const rows = Math.floor((b.h - 18) / 12);
      for (let c = 0; c < cols; c++) {
        for (let k = 0; k < rows; k++) {
          if (r() > 0.45) continue;
          const bucket = Math.min(4, Math.floor(r() * 5));
          WIN[bucket] += `M${(b.x + 4 + c * 8).toFixed(1)} ${BASE - b.h + 12 + k * 12}h3v4h-3z`;
        }
      }
    }
  }

  function grid(x0: number, x1: number, y0: number, y1: number, dx: number, dy: number, w: number, h: number, keep: number, seed: number) {
    const r = rng(seed);
    let d = "";
    for (let y = y0; y < y1; y += dy) for (let x = x0; x < x1; x += dx) if (r() < keep) d += `M${x} ${y}h${w}v${h}h${-w}z`;
    return d;
  }
  const crenel = (x: number, y: number, w: number, tw = 5) => {
    let d = "";
    for (let x0 = x; x0 + tw <= x + w + 0.1; x0 += tw * 2) d += `M${x0} ${y}v-5h${tw}v5z`;
    return d;
  };

  // Vidhana Soudha, centre x 830. Fill-free so one shape can be filled as stone, tricolour wash or outlined in lights.
  const VX = 830;
  const VS_D = [
    `M640 ${BASE}V556H1020V${BASE}Z`, // terrace and colonnade
    `M658 556V516H722V556ZM938 556V516H1002V556Z`, // corner pavilions
    `M722 556V520H938V556Z`,
    `M760 556V476H900V556Z`, // central portico
    `M772 476V452H888V476Z`,
    `M796 452V424H864V452Z`, // drum
    `M792 424Q792 366 ${VX} 364Q868 366 868 424Z`, // dome
    `M${VX - 2} 364V334h4V364Z`,
    `M${VX - 3.5} 334a3.5 3.5 0 1 1 7 0Z`,
    `M660 516Q690 484 720 516Z`, // pavilion domes
    `M940 516Q970 484 1000 516Z`,
    `M774 452Q782 434 790 452ZM870 452Q878 434 886 452Z`, // chhatris
    `M752 476Q760 458 768 476ZM892 476Q900 458 908 476Z`,
    `M690 516V500h4V516ZM966 516V500h4V516Z`,
  ].join("");
  let vsCol = "";
  for (let x = 648; x <= 1012; x += 10) vsCol += `M${x} 562V${BASE - 2}`;
  for (let x = 768; x <= 892; x += 8) vsCol += `M${x} 482V552`;
  const VSWIN =
    grid(662, 718, 524, 552, 8, 12, 4, 6, 0.8, 5) +
    grid(942, 998, 524, 552, 8, 12, 4, 6, 0.8, 6) +
    grid(728, 934, 526, 552, 9, 13, 4, 6, 0.65, 7) +
    grid(650, 1010, 568, 616, 12, 14, 5, 8, 0.4, 8);

  // Bangalore Palace turrets, centre x 1262, local origin on the ground line.
  const PAL_D =
    `M-72 4V-52H72V4Z M-86 4V-114H-54V4Z M54 4V-114H86V4Z M-28 4V-98H28V4Z ` +
    `M-32 -98V-122L-26 -134L-20 -122V-98Z M20 -98V-122L26 -134L32 -122V-98Z M-3 -98V-146h6V-98Z ` +
    crenel(-86, -114, 32) + crenel(54, -114, 32) + crenel(-28, -98, 56, 4) + crenel(-54, -52, 26) + crenel(28, -52, 26);
  const PAL_WIN = grid(-80, -58, -100, -20, 9, 16, 4, 8, 0.8, 9) + grid(58, 80, -100, -20, 9, 16, 4, 8, 0.8, 10) + grid(-22, 20, -86, -10, 9, 16, 4, 8, 0.7, 11) + grid(-66, -34, -44, -10, 11, 15, 4, 8, 0.7, 12) + grid(34, 66, -44, -10, 11, 15, 4, 8, 0.7, 13);

  // UB City, centre x 1112.
  const UB_D =
    `M-26 4V-238L-18 -264L0 -250L18 -264L26 -238V4Z M-1 -264V-306h2V-264Z ` +
    `M-68 4V-176L-30 -194V4Z M30 4V-150L70 -138V4Z`;
  const UB_WIN = grid(-22, 22, -228, -4, 8, 11, 5, 6, 0.55, 14) + grid(-64, -34, -168, -4, 8, 11, 4, 6, 0.5, 15) + grid(34, 66, -140, -4, 8, 11, 4, 6, 0.5, 16);
  const UB_STRIPE = "M-26 -120L26 -190M-26 -60L26 -130M-26 0L26 -70";

  // Lalbagh glasshouse, centre x 540.
  const LB_D = `M-76 4V-26H76V4Z M-76 -26L-46 -46H46L76 -26Z M-28 -26V-60H28V-26Z M-28 -60Q0 -98 28 -60Z M-1.5 -92V-108h3V-92Z`;
  const LB_RIBS = "M-46 -46V-26M-20 -46V-26M0 -46V-26M20 -46V-26M46 -46V-26M-14 -60Q-6 -84 0 -92M14 -60Q6 -84 0 -92M0 -60V-92M-28 -42H28";

  // Metro viaduct.
  const DECK = 568;
  const PILLARS = Array.from({ length: 13 }, (_, i) => -20 + i * 140);

  const STARS = (() => {
    const r = rng(5);
    return Array.from({ length: 170 }, (_, i) => ({
      x: r() * 1600,
      f: Math.pow(r(), 1.3),
      r: 0.55 + r() * 1.2,
      g: i % 3,
    }));
  })();

  const CLOUDS = (() => {
    const r = rng(9);
    return Array.from({ length: 10 }, (_, i) => ({
      f: r(),
      s: 0.8 + r() * 1.1,
      dur: 150 + r() * 170,
      delay: -r() * 240,
      op: 0.5 + r() * 0.4,
      i,
    }));
  })();

  const RAIN = (() => {
    const r = rng(31);
    return Array.from({ length: 120 }, () => ({ x: r() * 1700, y: r() * 1100 - 100, l: 14 + r() * 16 }));
  })();

  const SHIMMER = (() => {
    const r = rng(41);
    return Array.from({ length: 56 }, (_, i) => ({
      x: r() * 1600,
      y: WT + 8 + Math.pow(r(), 1.3) * 290,
      w: 20 + r() * 90,
      g: i % 3,
    }));
  })();

  const KITES = [
    { y: 0.12, dur: 90, delay: -10, s: 1.2 },
    { y: 0.2, dur: 120, delay: -60, s: 1 },
  ];
  const EGRETS = [0, 1, 2, 3].map((i) => ({ y: 700 + i * 36 + (i % 2) * 14, dur: 38 + i * 6, delay: -i * 8.5 }));

  interface Veh {
    lane: 0 | 1;
    kind: "car" | "bus" | "bike";
    colour: string;
    dur: number;
    del: number;
    x: number;
  }
  const VEHICLE_COLOURS = ["#e9e6df", "#b8352b", "#2f5f99", "#d4b13a", "#4b5563", "#f3f3f1", "#7e8c3a"];
  const VEHICLES: Veh[] = (() => {
    const r = rng(63);
    return Array.from({ length: 30 }, (_, i) => {
      const k = r();
      return {
        lane: (i % 2) as 0 | 1,
        kind: k < 0.12 ? "bus" : k < 0.3 ? "bike" : "car",
        colour: VEHICLE_COLOURS[Math.floor(r() * VEHICLE_COLOURS.length)],
        dur: 16 + r() * 14,
        del: -r() * 40,
        x: r() * 1600,
      };
    });
  })();

  const LAMPS = Array.from({ length: 16 }, (_, i) => 40 + i * 104);

  // Foreground trees: a cluster of canopy blobs, seeded so it never reshuffles.
  interface Blob {
    x: number;
    y: number;
    r: number;
  }
  function canopy(seed: number, cx: number, cy: number, rx: number, ry: number, n: number): Blob[] {
    const r = rng(seed);
    return Array.from({ length: n }, () => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r());
      const y = cy + Math.sin(a) * d * ry;
      return { x: cx + Math.cos(a) * d * rx, y: Math.min(y, cy + ry * 0.55), r: 26 + r() * 34 };
    });
  }
  const RAIN_TREE_R = canopy(71, 1500, 620, 210, 78, 30);
  const RAIN_TREE_L = canopy(72, 90, 640, 200, 74, 28);
  const GULMOHAR = canopy(73, 300, 706, 98, 40, 16);
  const BLOOM = (() => {
    const r = rng(74);
    return GULMOHAR.flatMap((b) => Array.from({ length: 5 }, () => ({ x: b.x + (r() - 0.5) * b.r * 1.6, y: b.y + (r() - 0.7) * b.r * 1.2, r: 2.4 + r() * 2.6 })));
  })();

  const hex = (h: string) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  function mix(a: string, b: string, t: number): string {
    const x = hex(a);
    const y = hex(b);
    return (
      "#" +
      [0, 1, 2]
        .map((i) =>
          Math.round(x[i] + (y[i] - x[i]) * t)
            .toString(16)
            .padStart(2, "0"),
        )
        .join("")
    );
  }
  const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
  const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  function smooth(a: number, b: number, v: number) {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
</script>

<script lang="ts">
  import { onMount } from "svelte";
  import { prefersReducedMotion } from "$lib/motion";
  import { sky, weather } from "./sky";
  import { water, honk } from "./ambience";

  export let compact = false;

  const u = `msc${counter++}`;

  let root: HTMLElement;
  let svg: SVGSVGElement;
  let cw = 1170;
  let ch = 702;
  let visible = true;
  let tabVisible = true;
  let reduced = false;
  let zipping = false;
  let honking = false;
  let zipTimer: ReturnType<typeof setTimeout> | undefined;
  let honkTimer: ReturnType<typeof setTimeout> | undefined;

  $: running = visible && tabVisible && !reduced;
  $: if (svg && typeof svg.pauseAnimations === "function") {
    if (running) svg.unpauseAnimations();
    else svg.pauseAnimations();
  }

  onMount(() => {
    reduced = prefersReducedMotion();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => (reduced = mq.matches);
    mq.addEventListener("change", onMq);
    const onVis = () => (tabVisible = !document.hidden);
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) visible = e.isIntersecting;
    });
    io.observe(root);
    return () => {
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
      clearTimeout(zipTimer);
      clearTimeout(honkTimer);
    };
  });

  function autoZip() {
    honk();
    honking = true;
    clearTimeout(honkTimer);
    honkTimer = setTimeout(() => (honking = false), 1500);
    if (reduced) return;
    zipping = true;
    clearTimeout(zipTimer);
    zipTimer = setTimeout(() => (zipping = false), 3800);
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      autoZip();
    }
  }

  // The view box follows the element's shape: the whole 1600-wide scene on a
  // wide box, a centred crop on a narrow one. The bottom edge is always anchored.
  $: aspect = cw > 0 && ch > 0 ? cw / ch : 5 / 3;
  $: vbH = clampTo(1600 / aspect, 560, aspect < 1.5 ? 780 : 960);
  $: vbW = Math.min(1600, vbH * aspect);
  $: vbX = clampTo(860 - vbW / 2, 0, 1600 - vbW);
  $: vbTop = 960 - vbH;
  $: vbox = `${vbX.toFixed(1)} ${vbTop.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`;

  $: s = $sky;
  $: city = s.city;
  $: p = s.palette;
  $: wx = $weather;
  $: rain = !!wx?.rain;
  $: cloudy = !!wx?.cloudy;
  $: day = s.daylight;
  $: n = smooth(5, -9, s.sunAlt); // how much of the city's lights are on
  $: grey = (rain ? 0.4 : cloudy ? 0.2 : 0) * day;
  $: top = mix(p.skyTop, "#7b8794", grey);
  $: midc = mix(p.skyMid, "#8d97a2", grey);
  $: hor = mix(p.skyHorizon, "#a4abb2", grey * 0.8);
  $: farC = mix(p.silhouette, p.haze, 0.62);
  $: midC = mix(p.silhouette, p.haze, 0.34);
  $: landC = mix(p.silhouette, p.haze, 0.14);
  $: nearC = p.silhouette;
  $: stoneC = mix(landC, "#d09a70", 0.68 * day);
  $: palaceC = mix(landC, "#b8704c", 0.6 * day);
  $: glassC = mix(landC, "#6d9fc4", 0.38 * day);
  $: roadC = mix(p.silhouette, "#000000", 0.2);
  $: waterDeep = mix(p.water, "#05101f", 0.45);
  $: cloudC = mix(mix(p.skyMid, "#ffffff", 0.78 * day + 0.08), "#6c7686", grey);
  $: starA = smooth(-2, -12, s.sunAlt) * (rain ? 0.25 : cloudy ? 0.6 : 1);
  $: treeC = mix(nearC, "#1f4a2c", 0.62 * (0.25 + 0.75 * day));
  $: treeHi = mix(treeC, "#4f7f3c", 0.35 * day);

  // Sun and moon on their arcs. Altitude maps linearly to height: the arc tops out
  // near the visible top of the sky at noon and sits on the skyline at the horizon.
  $: arcTop = vbTop + 90;
  // Alt 0 sits well above the tree line so a rising or setting sun is seen, then drops behind it.
  const arcBottom = GL - 120;
  const altY = (alt: number) =>
    alt >= 0
      ? arcBottom - Math.min(alt / 55, 1.12) * (arcBottom - arcTop)
      : arcBottom + Math.min(-alt, 8) * 9;
  const xMin = 230;
  const xMax = 1370;
  $: lo = Math.max(xMin, vbX + 70);
  $: hi = Math.min(xMax, vbX + vbW - 70);
  $: sunX = clampTo(800 + clampTo((s.sunAz - 180) / 78, -1, 1) * 570, lo, hi);
  $: sunY = altY(s.sunAlt);
  $: rainDim = rain ? 0.5 : cloudy ? 0.85 : 1;
  $: sunA = smooth(-2.5, 0.5, s.sunAlt) * rainDim;
  $: low = 1 - smooth(2, 26, s.sunAlt); // 1 at the horizon, 0 high up
  $: sunCore = mix("#fff6d8", "#ffa040", low * 0.8);
  $: sunRing = mix("#ffe08a", "#ff5a1f", low);
  $: glowBand = smooth(-9, -1, s.sunAlt) * (1 - smooth(4, 18, s.sunAlt)); // horizon warmth
  $: moonRise = 6 + s.moon.fraction * 24;
  $: moonP = ((((s.minutes / 60 - moonRise) % 24) + 24) % 24) / 12;
  $: moonX = clampTo(800 + (clamp01(moonP) - 0.5) * 1140, lo, hi);
  $: moonY = altY(s.moon.alt * 0.9);
  $: apart = smooth(60, 150, Math.hypot(moonX - sunX, (moonY - sunY) * 1.3));
  $: moonA = smooth(-2, 4, s.moon.alt) * (0.15 + 0.85 * (1 - day)) * (rain ? 0.4 : 1) * apart;

  // Phase of the moon as a lit shape on a disc of radius R.
  const R = 17;
  $: moonShape = (() => {
    const f = s.moon.fraction;
    const waxing = f < 0.5;
    const k = Math.cos(2 * Math.PI * (waxing ? f : 1 - f));
    const rx = Math.abs(k) * R;
    const d = `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${rx.toFixed(2)} ${R} 0 0 ${k > 0 ? 0 : 1} 0 ${-R}Z`;
    return { d, flip: !waxing };
  })();

  $: cloudCount = rain ? 10 : cloudy ? 8 : 4;
  $: cloudSpan = Math.max(110, 400 - vbTop);
  $: morning = (s.phase === "dawn" || s.phase === "sunrise" || s.phase === "morning") && !rain;
  $: ripple = $water && !reduced;
  $: vehCount = city.rush ? 30 : 12;
  $: vehSlow = city.rush ? 1.7 : 1;
  $: tower = (k: number) => smooth((k + 1) / 6 - 0.12, (k + 1) / 6 + 0.12, n);
  $: floodA = city.lit ? n : 0;
  $: reflK = 0.7;

  $: label = `Illustrated Bengaluru skyline over a lake in ${s.phaseLabel.toLowerCase()} light at ${s.timeText} IST${wx ? `, ${wx.label.toLowerCase()}` : ""}: Vidhana Soudha with its dome, UB City, Bangalore Palace turrets${city.metro ? " and a purple Namma Metro train on the viaduct" : ""}, rain trees on the shore and an auto-rickshaw on the lakeside road${city.lit ? ", with Vidhana Soudha lit up" : ""}.`;
</script>

<div
  class="scene"
  class:compact
  class:paused={!running}
  bind:this={root}
  bind:clientWidth={cw}
  bind:clientHeight={ch}
  style:background={top}
>
  <svg
    bind:this={svg}
    class="main"
    viewBox={vbox}
    preserveAspectRatio="xMidYMax slice"
    role="img"
    aria-label={label}
  >
    <defs>
      <linearGradient id="{u}-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color={top} />
        <stop offset="0.6" stop-color={midc} />
        <stop offset="1" stop-color={hor} />
      </linearGradient>
      <linearGradient id="{u}-water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color={mix(p.water, hor, 0.3)} />
        <stop offset="1" stop-color={waterDeep} />
      </linearGradient>
      <linearGradient id="{u}-fade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color={p.water} stop-opacity="0" />
        <stop offset="0.9" stop-color={waterDeep} stop-opacity="0.9" />
      </linearGradient>
      <linearGradient id="{u}-haze" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color={p.haze} stop-opacity="0.8" />
        <stop offset="1" stop-color={p.haze} stop-opacity="0" />
      </linearGradient>
      <radialGradient id="{u}-sunglow">
        <stop offset="0" stop-color={p.glow} stop-opacity="0.95" />
        <stop offset="0.22" stop-color={p.glow} stop-opacity="0.5" />
        <stop offset="1" stop-color={p.glow} stop-opacity="0" />
      </radialGradient>
      <radialGradient id="{u}-moonglow">
        <stop offset="0" stop-color="#dfe8ff" stop-opacity="0.55" />
        <stop offset="1" stop-color="#dfe8ff" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="{u}-city">
        <stop offset="0" stop-color={p.glow} stop-opacity="0.55" />
        <stop offset="1" stop-color={p.glow} stop-opacity="0" />
      </radialGradient>
      <radialGradient id="{u}-lamp">
        <stop offset="0" stop-color="#ffd98a" stop-opacity="0.95" />
        <stop offset="1" stop-color="#ffd98a" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="{u}-red">
        <stop offset="0" stop-color="#ff3b30" stop-opacity="0.95" />
        <stop offset="1" stop-color="#ff3b30" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="{u}-tri" gradientUnits="userSpaceOnUse" x1="0" y1="334" x2="0" y2={BASE}>
        <stop offset="0" stop-color="#ff9933" />
        <stop offset="0.38" stop-color="#ffb866" />
        <stop offset="0.55" stop-color="#ffffff" />
        <stop offset="0.72" stop-color="#7ed07a" />
        <stop offset="1" stop-color="#138808" />
      </linearGradient>
      <clipPath id="{u}-clipwater"><rect x="-100" y={WT} width="1800" height="400" /></clipPath>
      <filter id="{u}-ripple" filterUnits="userSpaceOnUse" x="-100" y={WT} width="1800" height="330">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.05" numOctaves="1" seed="3" result="n">
          {#if ripple}
            <animate
              attributeName="baseFrequency"
              dur="16s"
              values="0.004 0.05;0.007 0.065;0.004 0.05"
              repeatCount="indefinite"
            />
          {/if}
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G" />
      </filter>

      <!-- city layers, drawn once and reused for the reflection -->
      <g id="{u}-far"><path d={FAR_D} fill={farC} /></g>
      <g id="{u}-mid">
        <path d={MID_D} fill={midC} />
        {#each WIN as d, k}
          <path {d} fill={k === 4 ? "#cfe6ff" : "#ffd98a"} fill-opacity={tower(k) * 0.9} />
        {/each}
      </g>
      <g id="{u}-via">
        {#each PILLARS as x}
          <path d="M{x - 7} {RT + 6}V{DECK + 14}L{x - 16} {DECK + 6}H{x + 16}L{x + 7} {DECK + 14}V{RT + 6}Z" fill={midC} />
        {/each}
        <rect x="-40" y={DECK} width="1700" height="9" fill={mix(midC, nearC, 0.35)} />
        <rect x="-40" y={DECK - 3} width="1700" height="3" fill={mix(midC, p.haze, 0.3)} />
      </g>
      <g id="{u}-marks">
        <!-- Lalbagh glasshouse -->
        <g transform="translate(540 {GL})">
          <path d={LB_D} fill={mix(landC, "#8fb8a8", 0.3 * day)} />
          <path d={LB_RIBS} stroke={mix(landC, p.haze, 0.5)} stroke-width="1" fill="none" />
        </g>
        <!-- Vidhana Soudha -->
        <use href="#{u}-vs" fill={stoneC} />
        <path d={vsCol} stroke={mix(stoneC, "#000000", 0.45)} stroke-opacity="0.5" stroke-width="2.2" fill="none" />
        <path d={VSWIN} fill="#ffd98a" fill-opacity={n * 0.85} />
        <!-- Bangalore Palace -->
        <g transform="translate(1236 {GL})">
          <path d={PAL_D} fill={palaceC} />
          <path d={PAL_WIN} fill="#ffd98a" fill-opacity={n * 0.85} />
          <path d={PAL_WIN} fill={mix(palaceC, "#000000", 0.5)} fill-opacity={(1 - n) * 0.55} />
        </g>
        <!-- UB City -->
        <g transform="translate(1112 {GL})">
          <path d={UB_D} fill={glassC} />
          <path d={UB_STRIPE} stroke={p.glow} stroke-opacity={0.15 + 0.3 * day} stroke-width="3" />
          <path d={UB_WIN} fill="#ffe3a0" fill-opacity={n * 0.8} />
        </g>
      </g>
      <g id="{u}-vs" ><path d={VS_D} /></g>
    </defs>

    <!-- sky -->
    <rect x="-300" y={vbTop - 300} width="2200" height={GL + 304 - vbTop} fill="url(#{u}-sky)" />

    <g fill="#fffbe8" opacity={starA}>
      {#each [0, 1, 2] as g}
        <g class="star g{g}">
          {#each STARS.filter((st) => st.g === g) as st}
            <circle cx={st.x} cy={vbTop + st.f * (500 - vbTop)} r={st.r} />
          {/each}
        </g>
      {/each}
    </g>

    <!-- horizon warmth at sunrise and sunset -->
    <ellipse cx={sunX} cy={GL - 70} rx="760" ry="200" fill="url(#{u}-sunglow)" opacity={glowBand * 0.75 * rainDim} />

    <!-- sun: a halo, a coloured ring and a bright core, so it reads on any sky -->
    <g opacity={sunA}>
      <circle cx={sunX} cy={sunY} r={230 - low * 30} fill="url(#{u}-sunglow)" opacity="0.9" />
      <circle cx={sunX} cy={sunY} r="46" fill={sunRing} fill-opacity="0.3" />
      <circle cx={sunX} cy={sunY} r="33" fill={sunRing} />
      <circle cx={sunX} cy={sunY} r="29" fill={sunCore} />
    </g>

    <!-- moon -->
    <g transform="translate({moonX} {moonY})" opacity={moonA}>
      <circle r="90" fill="url(#{u}-moonglow)" />
      <circle r={R} fill="#2b3556" fill-opacity="0.6" />
      <path d={moonShape.d} fill="#f8f2dc" transform={moonShape.flip ? "scale(-1 1)" : undefined} />
    </g>

    <!-- clouds -->
    {#each CLOUDS as c}
      {#if c.i < cloudCount}
        <g class="cloud" style="animation-duration:{c.dur}s;animation-delay:{c.delay}s" opacity={rain ? 0.95 : c.op * (cloudy ? 1 : 0.8)}>
          <g transform="translate(0 {vbTop + 30 + c.f * cloudSpan}) scale({c.s})" fill={cloudC}>
            <ellipse rx="62" ry="16" />
            <ellipse cx="-42" cy="6" rx="40" ry="12" />
            <ellipse cx="38" cy="5" rx="46" ry="13" />
            <ellipse cx="0" cy="-11" rx="38" ry="14" />
          </g>
        </g>
      {/if}
    {/each}

    <!-- kites gliding over the city -->
    {#if morning}
      {#each KITES as k}
        <g class="bird" style="animation-duration:{k.dur}s;animation-delay:{k.delay}s">
          <g transform="translate(0 {vbTop + 90 + k.y * (GL - vbTop - 260)}) scale({k.s})">
            <path d="M-17 2Q-9 -6 0 -2Q9 -6 17 2Q9 -2 3 3L5 8L0 5L-5 8L-3 3Q-9 -2 -17 2Z" fill={nearC} />
          </g>
        </g>
      {/each}
    {/if}

    <!-- city -->
    <use href="#{u}-far" />
    <rect x="-20" y={GL - 180} width="1700" height="190" fill="url(#{u}-haze)" opacity="0.7" />
    <use href="#{u}-mid" />
    <rect x="-20" y={GL - 110} width="1700" height="120" fill="url(#{u}-haze)" opacity="0.5" />
    <use href="#{u}-via" />

    <!-- Namma Metro -->
    {#if city.metro}
      <g class="train" style="transform:translateX(-520px)">
        <g transform="translate(0 {DECK - 1})">
          {#each [0, 1, 2, 3, 4] as c}
            <g transform="translate({c * 60} 0)">
              <path d="M0 0V-17Q0 -22 6 -22H50Q56 -22 56 -17V0Z" fill="#7a2b8f" />
              <rect x="0" y="-8" width="56" height="3" fill="#b45bd1" />
              <rect x="4" y="-17" width="48" height="6" rx="1.5" fill="#f0def7" fill-opacity={0.35 + 0.4 * day} />
              <rect x="4" y="-17" width="48" height="6" rx="1.5" fill="#ffe8a8" fill-opacity={n * 0.9} />
            </g>
          {/each}
        </g>
      </g>
    {/if}

    <ellipse cx="900" cy={GL - 60} rx="520" ry="150" fill="url(#{u}-city)" opacity={n * 0.7} />
    <use href="#{u}-marks" />

    <!-- Vidhana Soudha: tricolour floodlights on Sunday evenings, and outline lights -->
    <use href="#{u}-vs" fill="url(#{u}-tri)" opacity={floodA * 0.6} class="flood" />
    <use
      href="#{u}-vs"
      fill="none"
      stroke={mix(p.glow, "#ffffff", 0.3)}
      stroke-width="2.4"
      stroke-dasharray="1.5 5"
      stroke-linecap="round"
      opacity={floodA}
    />
    <ellipse cx={VX} cy="470" rx="300" ry="170" fill="url(#{u}-sunglow)" opacity={floodA * 0.35} />

    <!-- road along the shore -->
    <rect x="-20" y={RT} width="1700" height={RB - RT} fill={roadC} />
    <rect x="-20" y={RT} width="1700" height="2" fill={mix(roadC, p.haze, 0.4)} />
    <path d="M-20 {RT + 16}H1620" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.5" stroke-dasharray="14 12" />
    <rect x="-20" y={RB} width="1700" height="7" fill={mix(nearC, "#000000", 0.25)} />
    <rect x="-20" y={RB} width="1700" height="1.5" fill={mix(roadC, p.haze, 0.5)} />
    {#each LAMPS as x}
      <path d="M{x} {RT + 4}V{RT - 34}h10" stroke={nearC} stroke-width="2" fill="none" />
      <circle cx={x + 10} cy={RT - 33} r="2.4" fill="#ffe3a0" fill-opacity={0.15 + n * 0.85} />
      <circle cx={x + 10} cy={RT - 33} r="20" fill="url(#{u}-lamp)" opacity={n} />
    {/each}

    <!-- traffic -->
    {#each VEHICLES as v, i}
      {#if i < vehCount}
        <g
          class="veh veh{v.lane}"
          style="transform:translateX({v.x}px);animation-duration:{v.dur * vehSlow}s;animation-delay:{v.del}s"
        >
          <g transform="translate(0 {v.lane === 0 ? RT + 19 : RT + 30}) scale({v.lane === 0 ? 1 : -1} 1)">
            {#if v.kind === "bus"}
              <rect x="-26" y="-18" width="52" height="17" rx="3" fill={mix(v.colour, nearC, 0.35 * (1 - day))} />
              <rect x="-22" y="-14" width="44" height="6" fill="#0b1220" fill-opacity="0.55" />
              <rect x="-22" y="-14" width="44" height="6" fill="#ffe3a0" fill-opacity={n * 0.8} />
              <circle cx="-20" cy="0" r="3.2" fill="#0b0f18" />
              <circle cx="18" cy="0" r="3.2" fill="#0b0f18" />
              <circle cx="-26" cy="-6" r="8" fill="url(#{u}-red)" opacity={n} />
              <circle cx="26" cy="-6" r="9" fill="url(#{u}-lamp)" opacity={n * 0.9} />
              <circle cx="-26" cy="-6" r="1.8" fill="#ff3b30" fill-opacity={0.35 + 0.65 * n} />
            {:else if v.kind === "bike"}
              <path d="M-7 -4H5L9 -9H12L10 -4Z" fill={mix(v.colour, nearC, 0.5 * (1 - day))} />
              <circle cx="-7" cy="0" r="3" fill="#0b0f18" />
              <circle cx="8" cy="0" r="3" fill="#0b0f18" />
              <circle cx="-6" cy="-11" r="2.4" fill={nearC} />
              <circle cx="-9" cy="-5" r="7" fill="url(#{u}-red)" opacity={n} />
              <circle cx="-9" cy="-5" r="1.4" fill="#ff3b30" fill-opacity={0.35 + 0.65 * n} />
            {:else}
              <path
                d="M-15 0V-6Q-15 -9 -12 -9H-8L-5 -14H7L11 -9H13Q16 -9 16 -6V0Z"
                fill={mix(v.colour, nearC, 0.55 * (1 - day))}
              />
              <path d="M-4 -9L-2 -13H6L9 -9Z" fill="#0b1220" fill-opacity="0.6" />
              <circle cx="-9" cy="0" r="3" fill="#0b0f18" />
              <circle cx="10" cy="0" r="3" fill="#0b0f18" />
              <circle cx="-15" cy="-5" r="9" fill="url(#{u}-red)" opacity={n} />
              <circle cx="17" cy="-5" r="10" fill="url(#{u}-lamp)" opacity={n * 0.9} />
              <circle cx="-15" cy="-5" r="1.9" fill="#ff3b30" fill-opacity={0.35 + 0.65 * n} />
              <circle cx="16" cy="-5" r="1.6" fill="#fff3c8" fill-opacity={0.2 + 0.8 * n} />
            {/if}
          </g>
        </g>
      {/if}
    {/each}

    <!-- lake -->
    <rect x="-100" y={WT} width="1800" height="400" fill="url(#{u}-water)" />
    <g clip-path="url(#{u}-clipwater)">
      <g filter={ripple ? `url(#${u}-ripple)` : undefined}>
        <g transform="translate(0 {GL * (1 + reflK)}) scale(1 -{reflK})" opacity={0.3 + n * 0.28}>
          <use href="#{u}-far" />
          <use href="#{u}-mid" />
          <use href="#{u}-via" />
          <use href="#{u}-marks" />
          <use href="#{u}-vs" fill="url(#{u}-tri)" opacity={floodA * 0.6} />
        </g>
        <!-- lamp and tail-light streaks -->
        <g opacity={n}>
          {#each LAMPS as x}
            <rect x={x + 7} y={WT + 6} width="6" height={50 + (x % 3) * 12} fill="url(#{u}-lamp)" opacity="0.6" />
          {/each}
          <rect x="0" y={WT + 4} width="1600" height="26" fill="#ff3b30" opacity={city.rush ? 0.1 : 0.05} />
        </g>
      </g>
      <rect x="-100" y={WT} width="1800" height="190" fill="url(#{u}-fade)" opacity="0.55" />
      <!-- sun and moon on the water -->
      <g opacity={sunA * 0.6 * smooth(-2, 6, s.sunAlt)} fill={p.glow}>
        {#each [0, 1, 2, 3, 4, 5, 6, 7] as k}
          <ellipse cx={sunX} cy={WT + 8 + k * 30} rx={12 + k * 7} ry="2.4" />
        {/each}
      </g>
      <g opacity={moonA * 0.5} fill="#e8eeff">
        {#each [0, 1, 2, 3, 4] as k}
          <ellipse cx={moonX} cy={WT + 8 + k * 34} rx={6 + k * 3} ry="1.7" />
        {/each}
      </g>
      <g fill={mix(p.glow, "#ffffff", 0.4)} opacity={0.12 + day * 0.14 + n * 0.1}>
        {#each SHIMMER as sh}
          <rect class="shimmer g{sh.g}" class:still={!$water} x={sh.x} y={sh.y} width={sh.w} height="1.5" rx="0.75" />
        {/each}
      </g>

      <!-- a pedal boat crossing -->
      <g class="boat" style="--y:{WT + 96}px">
        <g class="bob">
          <path d="M-52 2Q-24 5 6 5Q34 5 56 2" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.5" fill="none" />
          <path d="M-40 0H38L46 -10H-46Q-44 -4 -40 0Z" fill={mix("#f4f1e8", nearC, 0.7 * (1 - day))} />
          <path d="M-26 -10V-24H18V-10Z" fill={mix("#e8b42c", nearC, 0.6 * (1 - day))} fill-opacity="0.95" />
          <path d="M-30 -24H22" stroke={mix("#c48a14", nearC, 0.5 * (1 - day))} stroke-width="3" stroke-linecap="round" />
          <circle cx="44" cy="-13" r="2.4" fill="#ffd98a" fill-opacity={0.15 + n * 0.85} />
          <circle cx="44" cy="-13" r="10" fill="#ffd98a" fill-opacity={n * 0.25} />
        </g>
      </g>

      <!-- a coracle, drifting -->
      <g transform="translate(1010 {WT + 160})">
        <g class="bob slow">
          <ellipse cx="0" cy="3" rx="46" ry="5" fill="#ffffff" fill-opacity="0.16" />
          <path d="M-30 -2Q-26 8 0 9Q26 8 30 -2Z" fill={mix("#8a6a3c", nearC, 0.75 * (1 - day))} />
          <ellipse cx="0" cy="-2" rx="30" ry="4" fill={mix("#a98450", nearC, 0.75 * (1 - day))} />
          <circle cx="-4" cy="-17" r="4" fill={nearC} />
          <path d="M-9 -3Q-9 -14 -4 -13Q2 -14 2 -3Z" fill={nearC} />
          <path d="M6 -10L26 4" stroke={nearC} stroke-width="2" stroke-linecap="round" />
        </g>
      </g>
    </g>

    <!-- egrets over the water in the morning -->
    {#if morning}
      {#each EGRETS as b}
        <g class="bird" style="animation-duration:{b.dur}s;animation-delay:{b.delay}s">
          <g transform="translate(0 {b.y})">
            <path class="flap" d="M0 0q6-8 12 0q6-8 12 0" fill="none" stroke="#f6f4ee" stroke-width="2.2" stroke-linecap="round" />
          </g>
        </g>
      {/each}
    {/if}

    <!-- near bank and Garden City trees -->
    <path d="M-100 770Q150 790 270 852Q340 900 420 960H-100Z" fill={mix(nearC, "#1c3a22", 0.4 * day)} />
    <path d="M1700 790Q1500 800 1400 868Q1360 910 1340 960H1700Z" fill={mix(nearC, "#1c3a22", 0.4 * day)} />
    <path d="M-100 770Q150 790 270 852" stroke={treeHi} stroke-width="2" fill="none" opacity="0.7" />
    <path d="M1700 790Q1500 800 1400 868" stroke={treeHi} stroke-width="2" fill="none" opacity="0.7" />
    <!-- rain trees -->
    <path d="M1470 830Q1480 740 1452 650L1488 650Q1510 740 1520 830Z" fill={treeC} />
    <path d="M1470 700Q1410 676 1370 650M1500 690Q1560 664 1590 640" stroke={treeC} stroke-width="9" fill="none" stroke-linecap="round" />
    <path d="M60 820Q80 740 70 650L108 650Q120 740 128 820Z" fill={treeC} />
    <path d="M84 700Q40 676 0 660M110 690Q170 664 210 650" stroke={treeC} stroke-width="9" fill="none" stroke-linecap="round" />
    {#each [RAIN_TREE_R, RAIN_TREE_L] as blobs}
      <g fill={treeC}>
        {#each blobs as b}<circle cx={b.x} cy={b.y} r={b.r} />{/each}
      </g>
      <g fill={treeHi} opacity="0.55">
        {#each blobs as b}<circle cx={b.x - b.r * 0.15} cy={b.y - b.r * 0.35} r={b.r * 0.55} />{/each}
      </g>
    {/each}
    <!-- gulmohar -->
    <path d="M286 850Q296 790 288 720L312 720Q320 790 332 870Z" fill={treeC} />
    <g fill={treeC}>
      {#each GULMOHAR as b}<circle cx={b.x} cy={b.y} r={b.r} />{/each}
    </g>
    <g fill="#e4472b" opacity={0.3 + 0.65 * day}>
      {#each BLOOM as b}<circle cx={b.x} cy={b.y} r={b.r} />{/each}
    </g>

    <!-- weather -->
    {#if rain}
      <rect x="-300" y={vbTop - 300} width="2200" height="1300" fill="#1b2436" opacity={0.18 + 0.1 * day} />
      <g class="rain" stroke="#cfe3ff" stroke-opacity="0.45" stroke-width="1.2" stroke-linecap="round">
        {#each RAIN as r}
          <line x1={r.x} y1={r.y} x2={r.x - r.l * 0.25} y2={r.y + r.l} />
        {/each}
      </g>
    {/if}
  </svg>

  <!-- the auto-rickshaw: press it to honk and zip across -->
  <svg class="over" viewBox={vbox} preserveAspectRatio="xMidYMax slice" role="group" aria-label="Auto-rickshaw">
    <g transform="translate(1016 {RB - 2})">
      <g
        class="auto"
        class:zip={zipping}
        class:idle={running && !zipping}
        role="button"
        tabindex="0"
        aria-label="Auto-rickshaw. Press to honk."
        on:click={autoZip}
        on:keydown={onKey}
      >
        <rect class="hit" x="-42" y="-54" width="84" height="60" rx="10" fill="#000" fill-opacity="0" />
        <g transform="scale(1.3)">
          <!-- ground shadow -->
          <ellipse cx="0" cy="0.5" rx="30" ry="2.4" fill="#000" fill-opacity="0.25" />
          <!-- rear body, green -->
          <path d="M-30 -9V-26H12L17 -19L25 -12Q27 -9 23 -9Z" fill={mix("#1f9a4f", nearC, 0.7 * (1 - day))} />
          <!-- yellow hood -->
          <path d="M-31 -24Q-31 -38 -19 -38H3Q8 -38 11 -33L14 -26H-31Z" fill={mix("#f6c615", nearC, 0.7 * (1 - day))} />
          <!-- open passenger side -->
          <path d="M-26 -26V-15H8L11 -26Z" fill="#161a22" fill-opacity="0.78" />
          <circle cx="-14" cy="-21" r="3" fill={mix("#d9a98a", nearC, 0.8 * (1 - day))} />
          <!-- windscreen -->
          <path d="M11 -33L21 -22" stroke="#cfe0ea" stroke-opacity="0.8" stroke-width="1.6" />
          <!-- wheels -->
          <circle cx="-16" cy="-5" r="5.4" fill="#0b0f18" />
          <circle cx="-16" cy="-5" r="1.9" fill="#8b93a1" />
          <circle cx="20" cy="-5" r="5.4" fill="#0b0f18" />
          <circle cx="20" cy="-5" r="1.9" fill="#8b93a1" />
          <!-- lamps -->
          <circle cx="25" cy="-13" r="2" fill="#fff3c8" />
          <circle cx="25" cy="-13" r="14" fill="url(#{u}-lamp)" opacity={n} />
          <circle cx="-30" cy="-14" r="1.7" fill="#ff3b30" />
          <circle cx="-30" cy="-14" r="10" fill="url(#{u}-red)" opacity={n} />
        </g>
        {#if honking}
          <g class="bubble">
            <text x="6" y="-66" text-anchor="middle" font-size="22" font-weight="700" fill="#fff6d6" stroke="#1d1a14" stroke-width="4" paint-order="stroke" style="font-family:var(--font-display,serif)">pee-pee!</text>
          </g>
        {/if}
      </g>
    </g>
  </svg>
</div>

<style>
  .scene {
    position: relative;
    width: 100%;
    height: min(78vh, 720px);
    min-height: 300px;
    overflow: hidden;
    isolation: isolate;
  }
  .scene.compact {
    height: min(52vh, 460px);
    min-height: 240px;
  }
  @media (max-width: 720px) {
    .scene,
    .scene.compact {
      height: auto;
      min-height: 0;
      aspect-ratio: 5 / 4;
    }
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  .over {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .auto {
    pointer-events: auto;
    cursor: pointer;
    outline: none;
  }
  .auto:focus-visible .hit {
    stroke: var(--fjord, #a23b2a);
    stroke-width: 3;
    stroke-dasharray: 6 5;
  }
  .auto.idle {
    animation: putt 0.22s ease-in-out infinite alternate;
  }
  @keyframes putt {
    to {
      transform: translateY(-0.7px);
    }
  }
  .auto.zip {
    animation: zip 3.6s cubic-bezier(0.5, 0, 0.5, 1) both;
  }
  @keyframes zip {
    0% {
      transform: translateX(0);
    }
    50% {
      transform: translateX(780px);
    }
    50.01% {
      transform: translateX(-1250px);
    }
    100% {
      transform: translateX(0);
    }
  }
  .bubble {
    animation: peep 1.5s ease-out both;
  }
  @keyframes peep {
    0% {
      opacity: 0;
      transform: translateY(8px);
    }
    15%,
    70% {
      opacity: 1;
      transform: translateY(0);
    }
    100% {
      opacity: 0;
      transform: translateY(-6px);
    }
  }

  .star {
    animation: twinkle 4s ease-in-out infinite;
  }
  .star.g1 {
    animation-duration: 5.5s;
    animation-delay: -1.7s;
  }
  .star.g2 {
    animation-duration: 3.2s;
    animation-delay: -2.4s;
  }
  @keyframes twinkle {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0.35;
    }
  }

  .cloud {
    animation: drift linear infinite;
  }
  @keyframes drift {
    from {
      transform: translateX(-300px);
    }
    to {
      transform: translateX(1900px);
    }
  }

  .bird {
    animation: fly linear infinite;
  }
  @keyframes fly {
    from {
      transform: translateX(-80px);
    }
    to {
      transform: translateX(1700px);
    }
  }
  .flap {
    transform-box: fill-box;
    transform-origin: center;
    animation: flap 0.7s ease-in-out infinite alternate;
  }
  @keyframes flap {
    to {
      transform: scaleY(0.3);
    }
  }

  .train {
    animation: metro 46s linear infinite;
  }
  @keyframes metro {
    0% {
      transform: translateX(-520px);
    }
    45%,
    100% {
      transform: translateX(1900px);
    }
  }

  .veh {
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }
  .veh0 {
    animation-name: drive0;
  }
  .veh1 {
    animation-name: drive1;
  }
  @keyframes drive0 {
    from {
      transform: translateX(-80px);
    }
    to {
      transform: translateX(1700px);
    }
  }
  @keyframes drive1 {
    from {
      transform: translateX(1700px);
    }
    to {
      transform: translateX(-80px);
    }
  }

  .flood {
    transition: opacity 1.2s;
  }

  .shimmer {
    animation: shimmer 7s ease-in-out infinite alternate;
  }
  .shimmer.g1 {
    animation-duration: 9s;
    animation-delay: -3s;
  }
  .shimmer.g2 {
    animation-duration: 11s;
    animation-delay: -6s;
  }
  .shimmer.still {
    animation: none;
  }
  @keyframes shimmer {
    from {
      transform: translateX(-14px);
    }
    to {
      transform: translateX(14px);
    }
  }

  .boat {
    transform: translate(-160px, var(--y));
    animation: cross 130s linear infinite;
  }
  @keyframes cross {
    0% {
      transform: translate(-160px, var(--y));
    }
    42%,
    100% {
      transform: translate(1760px, var(--y));
    }
  }
  .bob {
    animation: bob 3.2s ease-in-out infinite alternate;
  }
  .bob.slow {
    animation-duration: 5s;
  }
  @keyframes bob {
    to {
      transform: translateY(2px);
    }
  }

  .rain {
    animation: rain 0.55s linear infinite;
  }
  @keyframes rain {
    from {
      transform: translate(0, -40px);
    }
    to {
      transform: translate(-10px, 40px);
    }
  }

  .scene.paused :global(*) {
    animation-play-state: paused !important;
  }
  @media (prefers-reduced-motion: reduce) {
    .scene :global(*) {
      animation: none !important;
    }
  }
</style>
