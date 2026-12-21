<script lang="ts">
  /**
   * The mix of game shapes, season by season, 1996-97 to 2025-26: one stacked bar per season.
   * Steps: 0 just 2025-26 · 1 every season, raw margins; the in-doubt (bottom) and lopsided (top) shapes lit ·
   * 2 bars glide to margins scaled to 2025-26 scoring, lopsided lit · 3 the season in progress (marked partial in the
   * data) joins at the right, after a gap · 4+ all.
   * The Raw/Scaled buttons override the step until the next one; hovering (or tapping) a bar shows its season's numbers.
   * Defaults are the NBA's; the NFL section passes its own data, steps, caption and label.
   * Outside a scrolly it shows step `still` (default: past the last one, i.e. everything).
   */
  import { onMount } from "svelte";
  import { Tween, prefersReducedMotion } from "svelte/motion";
  import { cubicInOut } from "svelte/easing";
  import nba from "@/data/nba-shapes/shape_mix_by_season.json";

  // ponytail: one entry per paragraph of the draft's "Was this a good season to watch?"
  type Step = { all: boolean; adj: boolean; lit: number[] | null; ppg?: boolean; now?: boolean }; // now: show the partial season
  const STEPS: Step[] = [
    { all: false, adj: false, lit: null },
    { all: true, adj: false, lit: [0, 1, 4, 5] },
    { all: true, adj: true, lit: [4, 5], ppg: true },
    { all: true, adj: true, lit: [4, 5], now: true },
  ];
  const DONE: Step = { all: true, adj: true, lit: null, now: true };

  let {
    data = nba,
    steps = STEPS,
    caption = "Share of NBA regular-season games in each shape",
    label = "Stacked bars of the share of NBA games in each shape for every season from 1996-97 to 2025-26. Raw, Blowouts and Steady runaways grow from 20% to 27% of games; scaled to 2025-26 scoring, they hold at 28%. 2025-26 has the most of any season either way. Comebacks stay between 16% and 19% every season.",
    still = 99,
  }: { data?: typeof nba; steps?: Step[]; caption?: string; label?: string; still?: number } = $props();
  const seasons = data.seasons;
  const shapes = data.shapes;
  const last = seasons.length - 1;
  const ref = seasons.filter(s => !("partial" in s && s.partial)).length - 1; // last full season: the scaling reference
  const GAP = ref < last ? 0.5 : 0; // slots of space before the partial season

  let root: HTMLElement;
  let step = $state(-1);
  let width = $state(900);
  let vh = $state(860);
  const cur = $derived(step < 0 ? steps[0] : (steps[step] ?? DONE));
  const end = $derived(cur.now ? last : ref); // rightmost bar shown
  let userAdj = $state<boolean | null>(null); // the reader's pick; cleared at the next step
  const adj = $derived(userAdj ?? cur.adj);
  let hi = $state<number | null>(null); // hovered season
  let hc = $state<number | null>(null); // hovered shape
  const mix = new Tween(
    seasons.map(s => s.raw),
    { duration: 1100, easing: cubicInOut }
  );
  $effect(() => {
    mix.set(
      seasons.map(s => (adj ? s.adj : s.raw)),
      { duration: prefersReducedMotion.current ? 0 : 1100 }
    );
  });

  const phone = $derived(width < 560);
  const LEFT = 34; // y labels
  const RIGHT = $derived(phone ? 40 : 200); // 2025-26's labels
  const TOP = 22; // room for the points-a-game notes
  const BOTTOM = 22;
  const plotH = $derived(Math.round(Math.max(220, Math.min(phone ? vh * 0.62 - 150 : vh - 32 - 150, width * 0.62))));
  const height = $derived(TOP + plotH + BOTTOM);
  const slot = $derived((width - LEFT - RIGHT) / (seasons.length + GAP));
  const bw = $derived(Math.max(3, slot - (phone ? 2 : 4)));
  const bx = (i: number) => LEFT + (i + (i > ref ? GAP : 0)) * slot + (slot - bw) / 2;
  const y = (v: number) => TOP + (1 - v) * plotH;
  // Segment c of bar i: from the top of the shapes below it to the top of its own.
  const seg = (m: number[], c: number) => {
    const lo = m.slice(0, c).reduce((a, b) => a + b, 0);
    return { y0: y(lo + m[c]), h: m[c] * plotH };
  };
  const pct = (v: number) => `${Math.round(100 * v)}%`;
  const every = (n: number, e: number) => [...Array(Math.ceil(e / n)).keys()].map(i => i * n).filter(i => e - i >= 3).concat(e);
  const ticks = $derived(every(slot < 22 ? 10 : 5, end)); // narrow bars: a label every 10 seasons, so they don't collide
  const short = (s: string) => (phone && s.length > 4 ? s.slice(2) : s); // 1996-97 -> 96-97; 1999 stays
  const hover = (e: PointerEvent) => {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    const x = e.clientX - r.left;
    let i = 0; // the shown bar nearest the pointer
    for (let j = 1; j <= end; j++) if (Math.abs(bx(j) + bw / 2 - x) < Math.abs(bx(i) + bw / 2 - x)) i = j;
    if (!cur.all && i !== ref) return void (hi = null);
    const v = 1 - (e.clientY - r.top - TOP) / plotH; // share from the bottom of the bar
    let acc = 0;
    hi = i;
    hc = mix.current[i].findIndex(m => (acc += m) >= v);
  };
  const leave = (e: PointerEvent) => {
    if (e.type === "pointercancel" || e.pointerType !== "touch") hi = null; // a tap keeps its tooltip
  };
  // Labels for the rightmost bar shown. The reference season's raw and scaled shares are the same, so its labels never move.
  const lab = $derived(mix.current[end].map((v, c) => ({ c, v, mid: mix.current[end].slice(0, c).reduce((a, b) => a + b, 0) + v / 2 })));

  onMount(() => {
    const resize = () => (vh = window.innerHeight);
    resize();
    addEventListener("resize", resize);
    const s = root.closest<HTMLElement>("[data-scrolly]");
    if (!s) step = still;
    else step = Number(s.dataset.step ?? -1);
    const on = (e: Event) => {
      step = (e as CustomEvent<number>).detail;
      userAdj = null;
      hi = null;
    };
    s?.addEventListener("step", on);
    return () => {
      removeEventListener("resize", resize);
      s?.removeEventListener("step", on);
    };
  });
</script>

<figure class="smx" class:phone bind:this={root} bind:clientWidth={width}>
  <figcaption>
    {caption}, {seasons[0].season} to {seasons[ref].season}{end > ref ? `, and ${seasons[last].season} so far` : ""}.
  </figcaption>
  <div class="bar">
    <ul class="key">
      {#each shapes as s}
        <li><span style:background={s.color}></span>{s.name}</li>
      {/each}
    </ul>
    <div class="mode" role="group" aria-label="Margins">
      <button type="button" class:on={!adj} aria-pressed={!adj} onclick={() => (userAdj = false)}>Raw margins</button>
      <button type="button" class:on={adj} aria-pressed={adj} onclick={() => (userAdj = true)}
        >Scaled to {seasons[ref].season} scoring</button
      >
    </div>
  </div>
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="plot" onpointermove={hover} onpointerdown={hover} onpointerleave={leave} onpointercancel={leave}>
  <svg
    {width}
    {height}
    role="img"
    aria-label={label +
      (ref < last
        ? ` The last bar is ${seasons[last].season} so far, ${seasons[last].games} games: ${pct(seasons[last].raw[4] + seasons[last].raw[5])} Steady runaways or Blowouts raw, ${pct(seasons[last].adj[4] + seasons[last].adj[5])} scaled.`
        : "")}
  >
    {#each [0, 0.25, 0.5, 0.75, 1] as v}
      <line class="grid" x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} />
      <text class="tick" x={LEFT - 6} y={y(v)} dy="0.35em" text-anchor="end">{pct(v)}</text>
    {/each}
    {#each mix.current as m, i}
      <g
        class="season"
        class:on={(cur.all || i === ref) && i <= end}
        style:--d="{(last - i) * 22}ms"
        style:transform-origin="0px {y(0)}px"
      >
        {#each m as _, c}
          {@const g = seg(m, c)}
          <rect class="seg" class:dim={cur.lit && !cur.lit.includes(c)} x={bx(i)} y={g.y0} width={bw}
            height={Math.max(0, g.h - 1)} fill={shapes[c].color} />
        {/each}
      </g>
    {/each}
    {#if hi !== null}
      <rect class="ring" x={bx(hi) - 2} y={TOP - 2} width={bw + 4} height={plotH + 3} rx="2" />
    {/if}
    {#each ticks as i}
      <text class="tick" x={bx(i) + bw / 2} y={height - 4} text-anchor={i === end ? "end" : i === 0 ? "start" : "middle"}
        dx={i === end ? bw / 2 : i === 0 ? -bw / 2 : 0}>{short(seasons[i].season)}</text
      >
    {/each}
    {#if cur.ppg}
      {#each [0, ref] as i}
        <text class="note" x={bx(i) + bw / 2} y={TOP - 8} text-anchor={i === 0 ? "start" : "end"} dx={i === 0 ? -bw / 2 : bw / 2}
          >{Math.round(seasons[i].ppg)} pts/game</text
        >
      {/each}
    {/if}
    {#if end > ref}
      <text class="note" x={bx(end) + bw / 2} y={TOP - 8} text-anchor="end" dx={bw / 2}>so far</text>
    {/if}
    {#each lab as l}
      <text class="lab" class:dim={cur.lit && !cur.lit.includes(l.c)} x={bx(end) + bw + 8} y={y(l.mid)} dy="0.35em"
        >{pct(l.v)}{phone ? "" : " " + shapes[l.c].name}</text
      >
    {/each}
  </svg>
  {#if hi !== null}
    {@const s = seasons[hi]}
    {@const flip = bx(hi) > width / 2}
    <div class="tip" style:left="{flip ? bx(hi) - 8 : bx(hi) + bw + 8}px" style:top="{TOP}px" class:flip>
      <div class="hd"><b>{s.season}</b> · {Math.round(s.ppg)} pts/game · {s.games.toLocaleString()} games</div>
      <table>
        <thead><tr><th></th><th class:on={!adj}>Raw</th><th class:on={adj}>Scaled</th></tr></thead>
        <tbody>
          {#each [5, 4, 3, 2, 1, 0] as c}
            <tr class:hot={c === hc}>
              <td><span style:background={shapes[c].color}></span>{shapes[c].name}</td>
              <td class:on={!adj}>{(100 * s.raw[c]).toFixed(1)}%</td>
              <td class:on={adj}>{(100 * s.adj[c]).toFixed(1)}%</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
  </div>
</figure>

<style>
  .smx {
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
  .bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: baseline;
    gap: 0.4rem 1rem;
    margin: 0 0 0.6rem;
  }
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 13px;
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
  .mode {
    display: flex;
    gap: 0.9rem;
    font-size: 13px;
    color: var(--color-muted-foreground);
  }
  .mode button {
    font: inherit;
    color: inherit;
    background: none;
    border: 0;
    padding: 0 0 1px;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition:
      color 0.3s,
      border-color 0.3s;
  }
  .mode .on {
    color: var(--color-foreground);
    font-weight: 700;
    border-bottom-color: var(--color-foreground);
  }
  .phone .key,
  .phone .mode {
    font-size: 11px;
    gap: 0.15rem 0.7rem;
  }
  svg {
    display: block;
    overflow: visible;
  }
  .grid {
    stroke: var(--color-border);
    stroke-width: 1;
  }
  .tick {
    font-size: 12px;
    fill: var(--color-muted-foreground);
  }
  .phone .tick {
    font-size: 10px;
  }
  .season {
    transform: scaleY(0);
    transition:
      transform 0.8s cubic-bezier(0.65, 0, 0.35, 1) var(--d),
      opacity 0.4s;
  }
  .season.on {
    transform: scaleY(1);
  }
  .plot {
    position: relative;
    touch-action: pan-y;
  }
  .ring {
    fill: none;
    stroke: var(--color-foreground);
    stroke-width: 1.5;
    pointer-events: none;
  }
  .tip {
    position: absolute;
    pointer-events: none;
    z-index: 2;
    padding: 0.45rem 0.6rem;
    font-size: 12px;
    line-height: 1.35;
    white-space: nowrap;
    background: var(--color-background);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
  }
  .tip.flip {
    transform: translateX(-100%);
  }
  .hd {
    margin-bottom: 0.25rem;
    color: var(--color-muted-foreground);
  }
  .hd b {
    color: var(--color-foreground);
  }
  .tip table {
    border-collapse: collapse;
    margin: 0;
    font-size: inherit;
  }
  .tip th,
  .tip td {
    padding: 1px 0 1px 0.7rem;
    border: 0;
    text-align: right;
    font-weight: 400;
    color: var(--color-muted-foreground);
  }
  .tip td:first-child {
    padding-left: 0;
    text-align: left;
    color: var(--color-foreground);
  }
  .tip td span {
    display: inline-block;
    width: 0.7em;
    height: 0.7em;
    margin-right: 0.35rem;
    border-radius: 2px;
  }
  .tip .on {
    color: var(--color-foreground);
    font-weight: 700;
  }
  .tip tr.hot td:first-child {
    font-weight: 700;
  }
  .phone .tip {
    font-size: 11px;
  }
  .seg {
    transition: opacity 0.4s;
  }
  .seg.dim {
    opacity: 0.15;
  }
  .lab {
    font-size: 12px;
    font-weight: 700;
    fill: var(--color-foreground);
    transition: opacity 0.4s;
  }
  .lab.dim {
    opacity: 0.3;
  }
  .phone .lab {
    font-size: 10px;
  }
  .note {
    font-size: 12px;
    font-weight: 700;
    fill: var(--color-foreground);
    animation: fade 0.5s 0.6s both;
  }
  .phone .note {
    font-size: 10px;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .season,
    .seg,
    .lab,
    .mode button {
      transition: none;
    }
    .note {
      animation: none;
    }
  }
</style>
