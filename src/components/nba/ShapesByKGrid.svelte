<script lang="ts">
  /**
   * Shapes by k, all at once (the NFL's "why six", like the notebook's PNG): one row per k = 4..8, one column per
   * frozen shape (grey); each k's average shapes are drawn in the column of the six they most resemble, with their
   * share of games. Lands when scrolled into view: rows draw in top to bottom. Not a scrolly.
   */
  import { onMount } from "svelte";

  type Center = { near: number; share: number; center: number[] };
  type Data = { games: number; seasons: string[]; six: { name: string; color: string; center: number[] }[]; k: Record<string, Center[]> };
  let { data }: { data: Data } = $props();

  const KS = [4, 5, 6, 7, 8];
  const mean = (m: number[]) => m.reduce((a, b) => a + b, 0) / m.length;
  const hits = (k: number, j: number) => data.k[k].filter(c => c.near === j).sort((a, b) => mean(a.center) - mean(b.center));
  const GAME = data.six[0].center.length - 1; // minutes: 48 NBA, 60 NFL

  let root: HTMLElement;
  let shown = $state(false);
  let width = $state(900);
  const phone = $derived(width < 560);
  const LABEL = $derived(phone ? 14 : 76); // "4 shapes"
  const GAP = $derived(phone ? 4 : 14);
  const RGAP = $derived(phone ? 8 : 12);
  const pw = $derived((width - LABEL - GAP * 5) / 6);
  const ph = $derived(Math.round(pw * (phone ? 0.95 : 0.68)));
  // Column titles: two lines when a name is wider than its column (monospace: ~0.6em a character at 13px).
  const wrap = (s: string) => {
    if (s.length * 7.8 <= pw) return [s];
    const sp = [...s].flatMap((c, i) => (c === " " ? [i] : []));
    const i = sp.reduce((a, b) => (Math.abs(b - s.length / 2) < Math.abs(a - s.length / 2) ? b : a));
    return [s.slice(0, i), s.slice(i + 1)];
  };
  const titles = $derived(data.six.map(s => wrap(s.name)));
  const HEAD = $derived(phone ? 8 : titles.some(t => t.length > 1) ? 38 : 22);
  const AXIS = 18;
  const height = $derived(HEAD + KS.length * ph + (KS.length - 1) * RGAP + AXIS);
  const LO = -12;
  const HI = 36;
  const x = (t: number) => (t / GAME) * pw;
  const y = (v: number) => ((HI - v) / (HI - LO)) * ph;
  const line = (m: number[]) => "M" + m.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("L");
  const pct = (p: number) => `${Math.round(100 * p)}%`;
  const label = (k: number, j: number) => {
    const h = hits(k, j);
    return h.length ? h.map(c => pct(c.share)).join(" + ") : phone ? "none" : "no shape of its own";
  };

  onMount(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && ((shown = true), io.disconnect()), { threshold: 0.25 });
    io.observe(root);
    return () => io.disconnect();
  });
</script>

<figure class="skg" class:phone class:shown bind:this={root} bind:clientWidth={width}>
  <figcaption>
    All {data.games.toLocaleString()} decided games, {data.seasons[0]} to {data.seasons[1]}, from the winner's side,
    clustered into 4 to 8 shapes. Each row is one count; each shape sits under the one of the six (grey) it most
    resembles, with its share of games. Light line: a 20-point lead.
  </figcaption>
  {#if phone}
    <ul class="key">
      {#each data.six as s}
        <li><span style:background={s.color}></span>{s.name}</li>
      {/each}
    </ul>
  {/if}
  <svg
    {width}
    {height}
    role="img"
    aria-label={KS.map(k => `${k} shapes: ` + data.six.map((s, j) => `${s.name} ${label(k, j)}`).join(", ")).join(". ") + "."}
  >
    {#each data.six as s, j}
      {@const ox = LABEL + j * (pw + GAP)}
      {#if phone}
        <line class="swatch" x1={ox} x2={ox + pw} y1="2" y2="2" style:stroke={s.color} />
      {:else}
        {#each titles[j] as t, l}
          <text class="title" x={ox} y={HEAD - 8 - (titles[j].length - 1 - l) * 15}>{t}</text>
        {/each}
      {/if}
    {/each}
    {#each KS as k, r}
      {@const oy = HEAD + r * (ph + RGAP)}
      <text class="row" class:six={k === 6} x={LABEL - (phone ? 4 : 10)} y={oy + ph / 2} dy="0.35em" text-anchor="end"
        >{phone ? k : `${k} shapes`}</text
      >
      {#each data.six as s, j}
        {@const h = hits(k, j)}
        <g class="panel" transform="translate({LABEL + j * (pw + GAP)},{oy})" style:--d="{r * 160}ms">
          <title>{s.name}, {k} shapes: {label(k, j)}</title>
          {#each [1, 2, 3] as q}
            <line class="qtr" x1={x((q * GAME) / 4)} x2={x((q * GAME) / 4)} y1="0" y2={ph} />
          {/each}
          <line class="grid" x1="0" x2={pw} y1={y(20)} y2={y(20)} />
          {#if j === 0 && !phone}
            <text class="tick" x="3" y={y(20) + 12}>+20 pts</text>
          {/if}
          <line class="zero" x1="0" x2={pw} y1={y(0)} y2={y(0)} />
          <path class="ghost" d={line(s.center)} />
          {#each h as c}
            <path class="fit" d={line(c.center)} pathLength="1" style:stroke={s.color} />
          {/each}
          <text class="share" class:none={!h.length} x={phone ? 2 : 5} y={phone ? 10 : 15}>{label(k, j)}</text>
          {#if r === KS.length - 1 && !phone}
            {#each ["Q1", "Q2", "Q3", "Q4"] as q, i}
              <text class="tick" x={x(((2 * i + 1) * GAME) / 8)} y={ph + 14} text-anchor="middle">{q}</text>
            {/each}
          {/if}
        </g>
      {/each}
    {/each}
  </svg>
</figure>

<style>
  /* Breaks out of the text column, like the wide scrolly charts. */
  .skg {
    --w: min(1100px, 100vw - 2rem);
    width: var(--w);
    margin: 1.5rem 0 2rem calc(50% - var(--w) / 2);
    font-size: 13px;
    color: var(--color-foreground);
  }
  figcaption {
    margin: 0 0 0.75rem;
    color: var(--color-muted-foreground);
    line-height: 1.4;
    font-size: 14px;
  }
  .phone figcaption {
    font-size: 12px;
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 0.15rem 0.7rem;
    margin: 0 0 0.6rem;
    padding: 0;
    list-style: none;
    font-size: 11px;
  }
  .key li {
    margin: 0;
    line-height: 1.3;
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }
  .key span {
    width: 0.8em;
    height: 0.8em;
    border-radius: 2px;
  }
  svg {
    display: block;
    overflow: visible;
  }
  .title,
  .row.six {
    font-weight: 700;
    fill: var(--color-foreground);
  }
  .row {
    fill: var(--color-muted-foreground);
  }
  .phone .row {
    font-size: 11px;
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
    stroke-width: 6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .phone .ghost {
    stroke-width: 4;
  }
  .fit {
    fill: none;
    stroke-width: 2.2;
    stroke-linejoin: round;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
  }
  .phone .fit {
    stroke-width: 1.6;
  }
  .share {
    fill: var(--color-foreground);
    font-variant-numeric: tabular-nums;
    opacity: 0;
  }
  .share.none {
    fill: var(--color-muted-foreground);
    font-style: italic;
  }
  .phone .share {
    font-size: 9px;
  }
  .tick {
    font-size: 12px;
    fill: var(--color-muted-foreground);
  }
  /* Lands: each row's curves draw in, then its shares fade up, rows a beat apart. */
  .shown .fit {
    stroke-dashoffset: 0;
    transition: stroke-dashoffset 0.9s cubic-bezier(0.65, 0, 0.35, 1) var(--d);
  }
  .shown .share {
    opacity: 1;
    transition: opacity 0.4s calc(var(--d) + 0.6s);
  }
  @media (prefers-reduced-motion: reduce) {
    .fit {
      stroke-dashoffset: 0;
    }
    .share {
      opacity: 1;
    }
    .shown .fit,
    .shown .share {
      transition: none;
    }
  }
</style>
