<script lang="ts">
  /**
   * Why six: k-means at k = 4..8 on every game, 1996-97 to 2025-26. One panel per frozen shape (grey);
   * each k's average shapes are drawn in the panel of the six they most resemble, with their share.
   * Steps: 0 the six in grey · 1..5 k = 4, 5, 6, 7, 8 · 6 back to six · 7 Second-half pull-away alone.
   * Curves glide between k, so a shape that
   * splits pulls apart from one line into two, and one that has no match fades out onto its grey.
   */
  import { onMount } from "svelte";
  import { Tween, prefersReducedMotion } from "svelte/motion";
  import { cubicInOut } from "svelte/easing";
  import data from "@/data/nba-shapes/shapes_by_k.json";

  // ponytail: one step per paragraph of the draft's "Why six" (intro, k = 4..8, the six again, the pull-away note)
  const STEPS: (number | null)[] = [null, 4, 5, 6, 7, 8, 6, 6];
  const FOCUS: Record<number, number> = { 7: 2 }; // step -> the one panel left lit
  const KS = [4, 5, 6, 7, 8];
  type Center = { near: number; share: number; center: number[] };
  const ladder = data.k as Record<string, Center[]>;
  const SSE = data.sse as Record<string, number>; // k-means sum of squared errors, points², over all games
  const mean = (m: number[]) => m.reduce((a, b) => a + b, 0) / m.length;
  const hits = (k: number | null, j: number) =>
    k === null ? [] : ladder[k].filter(c => c.near === j).sort((a, b) => mean(a.center) - mean(b.center));
  // Two line slots per panel. One match: both slots on it, so a split reads as one line pulling apart.
  // No match: both slots rest on the grey shape, hidden.
  const slots = (k: number | null) =>
    data.six.map((s, j) => {
      const h = hits(k, j);
      const a = h[0]?.center ?? s.center;
      return [a, h[1]?.center ?? a];
    });

  let root: HTMLElement;
  let step = $state(-1);
  let width = $state(900);
  let vh = $state(860);
  const k = $derived(step < 0 ? null : (STEPS[Math.min(step, STEPS.length - 1)] ?? null));
  const focus = $derived(FOCUS[step] ?? -1);
  const curves = new Tween(slots(null), { duration: 1000, easing: cubicInOut });
  $effect(() => {
    curves.set(slots(k), { duration: prefersReducedMotion.current ? 0 : 1000 });
  });

  const phone = $derived(width < 560);
  const cols = $derived(phone ? 2 : 3);
  const rows = $derived(6 / cols);
  const GAP = $derived(phone ? 12 : 24);
  const TITLE = $derived(phone ? 22 : 28);
  const AXIS = 18; // quarter labels under the bottom row
  const pw = $derived((width - GAP * (cols - 1)) / cols);
  const avail = $derived((phone ? vh * 0.62 - 120 : vh - 32 - 84) / rows - TITLE - GAP);
  const ph = $derived(Math.round(Math.max(60, Math.min(pw * 0.8, avail))));
  const height = $derived(rows * (TITLE + ph) + (rows - 1) * GAP + AXIS);
  const LO = -12;
  const HI = 32;
  const x = (t: number) => (t / 48) * pw;
  const y = (v: number) => TITLE + ((HI - v) / (HI - LO)) * ph;
  const line = (m: number[]) => "M" + m.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("L");
  const pct = (p: number) => `${Math.round(100 * p)}%`;
  const label = (k: number | null, j: number) => {
    if (k === null) return "";
    const h = hits(k, j);
    return h.length ? h.map(c => pct(c.share)).join(" + ") : "no shape of its own";
  };

  onMount(() => {
    const resize = () => (vh = window.innerHeight);
    resize();
    addEventListener("resize", resize);
    const s = root.closest<HTMLElement>("[data-scrolly]");
    if (!s) step = 3; // outside a scrolly: show k = 6
    else step = Number(s.dataset.step ?? -1);
    const on = (e: Event) => (step = (e as CustomEvent<number>).detail);
    s?.addEventListener("step", on);
    return () => {
      removeEventListener("resize", resize);
      s?.removeEventListener("step", on);
    };
  });
</script>

<figure class="sk" class:phone bind:this={root} bind:clientWidth={width}>
  <figcaption>
    All {data.games.toLocaleString()} games, {data.seasons[0]} to {data.seasons[1]}, from the winner's side. Grey: the
    six shapes. Color: the average shapes k-means finds when asked for that many, each drawn on the grey shape it most
    resembles, with its share of games. Light line: a 20-point lead. SSE: each game's squared distance to its nearest
    shape, summed over all games. Lower SSE means games sit closer to their shapes, but it always drops as shapes are
    added, so it can't choose k on its own.
  </figcaption>
  <div class="ks" aria-hidden="true">
    <span class="ks-lab">Shapes</span>
    {#each KS as n}
      <span class="k" class:on={n === k}>{n}</span>
    {/each}
    <span class="ks-lab">SSE</span>
    {#each KS as n}
      <span class="sse" class:on={n === k}>{Math.round(SSE[n] / 1e6)}M</span>
    {/each}
  </div>
  <svg
    {width}
    {height}
    role="img"
    aria-label={k === null
      ? "The six game shapes in grey: " + data.six.map(s => s.name).join(", ") + "."
      : `With ${k} shapes: ` + data.six.map((s, j) => `${s.name} ${label(k, j)}`).join("; ") + "."}
  >
    {#each data.six as s, j}
      {@const ox = (j % cols) * (pw + GAP)}
      {@const oy = Math.floor(j / cols) * (TITLE + ph + GAP)}
      {@const n = hits(k, j).length}
      <g class="panel" class:dim={focus >= 0 && focus !== j} transform="translate({ox},{oy})">
        <title>{s.name}{k === null ? "" : `, ${k} shapes: ${label(k, j)}`}</title>
        <line class="swatch" x1="0" x2="12" y1={TITLE - 13} y2={TITLE - 13} style:stroke={s.color} />
        <text class="title" x="18" y={TITLE - 9}>{s.name}</text>
        {#each [12, 24, 36] as q}
          <line class="qtr" x1={x(q)} x2={x(q)} y1={TITLE} y2={TITLE + ph} />
        {/each}
        <line class="grid" x1="0" x2={pw} y1={y(20)} y2={y(20)} />
        <text class="tick lead" x="3" y={y(20) + 12}>+20 pts</text>
        <line class="zero" x1="0" x2={pw} y1={y(0)} y2={y(0)} />
        <path class="ghost" d={line(s.center)} />
        {#each curves.current[j] as m}
          <path class="fit" class:on={n > 0} d={line(m)} style:stroke={s.color} />
        {/each}
        {#key k}
          <text class="share" class:none={k !== null && n === 0} x="6" y={TITLE + 16}>{label(k, j)}</text>
        {/key}
        {#if Math.floor(j / cols) === rows - 1}
          {#each ["Q1", "Q2", "Q3", "Q4"] as q, i}
            <text class="tick" x={x(6 + 12 * i)} y={TITLE + ph + 14} text-anchor="middle">{q}</text>
          {/each}
        {/if}
      </g>
    {/each}
  </svg>
</figure>

<style>
  .sk {
    margin: 0;
    width: 100%;
    font-size: 14px;
    color: var(--color-foreground);
  }
  figcaption {
    margin: 0 0 0.5rem;
    color: var(--color-muted-foreground);
    line-height: 1.4;
  }
  .phone figcaption {
    font-size: 12px;
  }
  .ks {
    display: grid;
    grid-template-columns: auto repeat(5, 2.75rem);
    justify-content: start;
    justify-items: center;
    align-items: baseline;
    column-gap: 0.4rem;
    row-gap: 0.15rem;
    margin: 0 0 0.75rem;
    font-variant-numeric: tabular-nums;
    color: var(--color-muted-foreground);
  }
  .ks-lab {
    font-size: 13px;
    justify-self: start;
    margin-right: 0.5rem;
  }
  .sse {
    font-size: 13px;
    transition: color 0.3s;
  }
  .sse.on {
    color: var(--color-foreground);
    font-weight: 700;
  }
  .k {
    font-size: 18px;
    min-width: 1ch;
    text-align: center;
    border-bottom: 2px solid transparent;
    transition:
      color 0.3s,
      border-color 0.3s;
  }
  .k.on {
    color: var(--color-foreground);
    font-weight: 700;
    border-bottom-color: var(--color-foreground);
  }
  svg {
    display: block;
    overflow: visible;
  }
  .panel {
    transition: opacity 0.5s;
  }
  .panel.dim {
    opacity: 0.25;
  }
  .title {
    font-weight: 700;
    fill: var(--color-foreground);
  }
  .swatch {
    stroke-width: 3;
    stroke-linecap: round;
  }
  .qtr,
  .grid {
    stroke: var(--color-border);
    stroke-width: 1;
  }
  .zero {
    stroke: #9a9a9a;
    stroke-width: 1;
  }
  .ghost {
    fill: none;
    stroke: var(--color-muted-foreground);
    stroke-opacity: 0.28;
    stroke-width: 7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .fit {
    fill: none;
    stroke-width: 2.5;
    stroke-linejoin: round;
    opacity: 0;
    transition: opacity 0.6s;
  }
  .fit.on {
    opacity: 1;
  }
  .share {
    fill: var(--color-foreground);
    font-variant-numeric: tabular-nums;
    animation: fade 0.5s 0.4s both;
  }
  .share.none {
    fill: var(--color-muted-foreground);
    font-style: italic;
  }
  .tick {
    font-size: 12px;
    fill: var(--color-muted-foreground);
  }
  .tick.lead {
    font-size: 11px;
  }
  .phone .tick.lead {
    font-size: 10px;
  }
  .phone .title,
  .phone .share {
    font-size: 11px;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fit,
    .panel,
    .k,
    .sse {
      transition: none;
    }
    .share {
      animation: none;
    }
  }
</style>
