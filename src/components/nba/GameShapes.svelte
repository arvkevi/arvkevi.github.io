<script lang="ts">
  /**
   * The six game shapes, 2025-26. Every game is drawn from the winner's side.
   * Steps: 0 all games in one chart, grey · 1 the games move into their six shapes (colored, with
   * the k-means center in bold and the share of games) · 2+ Boston's two 8-point wins light up.
   * Outside a scrolly it shows step `still` (default: the last one).
   */
  import { onMount } from "svelte";
  import season from "@/data/nba-shapes/season_2025_26.json";
  import opener from "@/data/nba-shapes/same_margin_two_games.json";

  const shapes = season.shapes.map(s => ({ ...s, games: [] as number[][] }));
  for (const g of season.games) shapes[g.s].games.push(g.hp > g.ap ? g.m : g.m.map(v => -v));
  const total = season.games.length;
  const pair = opener.map(o => ({
    ...o,
    m: o.score.map(([a, b]) => a - b),
    s: season.games.find(g => g.id === o.id)!.s,
  }));

  let { still = 99 }: { still?: number } = $props();
  let root: HTMLElement;
  let step = $state(-1);
  let width = $state(900);
  let vh = $state(860);
  const phone = $derived(width < 560);
  const cols = $derived(phone ? 2 : 3);
  const rows = $derived(6 / cols);
  const GAP = $derived(phone ? 12 : 24);
  const TITLE = $derived(phone ? 22 : 28);
  const pw = $derived((width - GAP * (cols - 1)) / cols);
  const AX = 18; // the quarter labels under the plot
  const avail = $derived(((phone ? vh * 0.62 - 102 : vh - 32 - 44) - AX) / rows - TITLE - GAP);
  const ph = $derived(Math.round(Math.max(60, Math.min(pw * 0.95, avail))));
  const plotH = $derived(rows * (TITLE + ph) + (rows - 1) * GAP);
  const height = $derived(plotH + AX);
  const LO = -25;
  const HI = 40;
  // Panel-local coordinates; each shape's group is moved and scaled as a whole.
  const x = (t: number) => (t / 48) * pw;
  const y = (v: number) => ((HI - Math.max(LO, Math.min(HI, v))) / (HI - LO)) * ph;
  const line = (m: number[]) => "M" + m.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("L");
  const cell = (k: number) => [(k % cols) * (pw + GAP), Math.floor(k / cols) * (TITLE + ph + GAP) + TITLE];
  const split = $derived(step >= 1);
  const place = (k: number) => {
    if (split) return `translate(${cell(k)[0]}px, ${cell(k)[1]}px) scale(1, 1)`;
    return `translate(0px, ${TITLE}px) scale(${width / pw}, ${(plotH - TITLE) / ph})`;
  };
  const pct = (n: number) => `${Math.round((100 * n) / total)}%`;
  const ticks = [-20, 0, 20, 40];
  const signed = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
  const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

  onMount(() => {
    const resize = () => (vh = window.innerHeight);
    resize();
    addEventListener("resize", resize);
    const s = root.closest<HTMLElement>("[data-scrolly]");
    if (!s) step = still;
    else step = Number(s.dataset.step ?? -1);
    const on = (e: Event) => (step = (e as CustomEvent<number>).detail);
    s?.addEventListener("step", on);
    return () => {
      removeEventListener("resize", resize);
      s?.removeEventListener("step", on);
    };
  });
</script>

<figure class="gs" class:phone bind:this={root} bind:clientWidth={width}>
  <figcaption>
    {total.toLocaleString()} NBA games of 2025-26, one line each: the winner's lead in points, minute by minute{split
      ? ", sorted into six shapes by k-means. Bold: each shape's center, with its share of games."
      : "."}
  </figcaption>
  <svg
    {width}
    {height}
    role="img"
    aria-label={"Six game shapes in 2025-26: " +
      shapes.map(s => `${s.name} ${pct(s.games.length)}`).join(", ") +
      "."}
  >
    <g class="whole" class:on={!split}>
      <text class="title" x="0" y={TITLE - 9}>Every game</text>
      {#each ticks as v}
        <text class="tick" x={width} y={TITLE + ((HI - v) / (HI - LO)) * (plotH - TITLE)} dy="-4" text-anchor="end"
          >{signed(v)}</text
        >
      {/each}
      {#each QUARTERS as q, i}
        <text class="tick" x={((6 + 12 * i) / 48) * width} y={height - 3} text-anchor="middle">{q}</text>
      {/each}
    </g>

    {#each shapes as s, k}
      <g class="shape" style:transform={place(k)} style:--d="{k * 70}ms" style:stroke={split ? s.color : "#9a9a9a"}>
        <title>{s.name}: {s.games.length} games, {pct(s.games.length)} of 2025-26</title>
        {#each [12, 24, 36] as q}
          <line class="rule" x1={x(q)} x2={x(q)} y1="0" y2={ph} />
        {/each}
        {#each [-20, 20] as v}
          <line class="rule" x1="0" x2={pw} y1={y(v)} y2={y(v)} />
        {/each}
        <line class="zero" x1="0" x2={pw} y1={y(0)} y2={y(0)} />
        {#each s.games as m}
          <path class="game" d={line(m)} />
        {/each}
        <path class="center" class:on={split} d={line(s.center)} />
      </g>
      <g class="label" class:on={split} transform="translate({cell(k)[0]},{cell(k)[1] - TITLE})">
        <text class="title" x="0" y={TITLE - 9}>{s.name}</text>
        <text class="share" x={pw} y={TITLE - 9} text-anchor="end">{pct(s.games.length)}</text>
        {#each [-20, 20] as v}
          <text class="tick in" x="3" y={TITLE + y(v) - 4}>{signed(v)}{v === 20 ? " pts" : ""}</text>
        {/each}
        {#if Math.floor(k / cols) === rows - 1}
          {#each QUARTERS as q, i}
            <text class="tick" x={x(6 + 12 * i)} y={TITLE + ph + 14} text-anchor="middle">{q}</text>
          {/each}
        {/if}
      </g>
    {/each}

    {#each pair as p}
      <g class="pair" class:on={step >= 2} transform="translate({cell(p.s)[0]},{cell(p.s)[1]})">
        <path d={line(p.m)} />
        <text x={x(48) - 4} y={y(Math.max(...p.m.slice(36))) - 8} text-anchor="end">BOS vs {p.opp}</text>
      </g>
    {/each}
  </svg>
</figure>

<style>
  .gs {
    margin: 0;
    width: 100%;
    font-size: 14px;
    color: var(--color-foreground);
  }
  figcaption {
    margin: 0 0 0.75rem;
    color: var(--color-muted-foreground);
    line-height: 1.4;
  }
  .phone figcaption {
    font-size: 12px;
  }
  svg {
    display: block;
    overflow: visible;
  }
  .shape {
    transition:
      transform 1.3s cubic-bezier(0.65, 0, 0.35, 1) var(--d),
      stroke 0.8s ease var(--d);
  }
  .game {
    fill: none;
    stroke-width: 0.75;
    stroke-opacity: 0.12;
    vector-effect: non-scaling-stroke;
  }
  .zero {
    stroke: #b5b5b5;
    stroke-width: 0.75;
    vector-effect: non-scaling-stroke;
  }
  .rule {
    stroke: var(--color-border);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .center {
    fill: none;
    stroke-width: 3;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
    opacity: 0;
    transition: opacity 0.6s 1.2s;
  }
  .center.on {
    opacity: 1;
  }
  .label,
  .whole,
  .pair {
    opacity: 0;
    transition: opacity 0.6s;
  }
  .label.on {
    opacity: 1;
    transition-delay: 1s;
  }
  .whole.on,
  .pair.on {
    opacity: 1;
  }
  .title {
    font-weight: 700;
    fill: var(--color-foreground);
  }
  .share,
  .tick {
    fill: var(--color-muted-foreground);
  }
  .tick {
    font-size: 13px;
  }
  .tick.in {
    font-size: 11px;
    paint-order: stroke;
    stroke: var(--color-background);
    stroke-width: 3px;
  }
  .phone .tick {
    font-size: 10px;
  }
  .pair path {
    fill: none;
    stroke: var(--color-foreground);
    stroke-width: 2;
    stroke-linejoin: round;
  }
  .pair text {
    fill: var(--color-foreground);
    font-weight: 700;
    paint-order: stroke;
    stroke: var(--color-background);
    stroke-width: 3px;
  }
  .phone .title,
  .phone .share {
    font-size: 11px;
  }
  @media (prefers-reduced-motion: reduce) {
    .shape,
    .center,
    .label,
    .whole,
    .pair {
      transition: none;
    }
  }
</style>
