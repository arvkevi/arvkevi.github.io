<script lang="ts">
  /**
   * One team's season: every game's margin from that team's side, minute by minute.
   * Steps: 0 the games fill in, in date order, with the opener's two games in color ·
   * 1+ the team's average line and ±1 standard-deviation band, labeled on the chart.
   */
  import { onMount } from "svelte";
  import season from "@/data/nba-shapes/season_2025_26.json";
  import opener from "@/data/nba-shapes/same_margin_two_games.json";

  const TEAM = "BOS"; // ponytail: one team for now; make it a prop when a second team needs this chart
  const CITY = "Boston";
  const team = season.teams.find(d => d.team === TEAM)!;
  const pair = new Map(opener.map(o => [o.id, o]));
  const games = season.games
    .filter(g => g.home === TEAM || g.away === TEAM)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(g => {
      const home = g.home === TEAM;
      return {
        ...g,
        home,
        opp: home ? g.away : g.home,
        m: home ? g.m : g.m.map(v => -v),
        pts: home ? [g.hp, g.ap] : [g.ap, g.hp],
      };
    });

  let root: HTMLElement;
  let step = $state(-1);
  let width = $state(640);
  const height = $derived(Math.round(Math.min(460, Math.max(300, width * 0.64))));
  const M = { t: 12, r: 78, b: 34, l: 42 };
  const LIM = 40; // margins past ±40 are clipped, as in the notebook
  const x = (t: number) => M.l + (t / 48) * (width - M.l - M.r);
  const y = (v: number) =>
    M.t + ((LIM - Math.max(-LIM, Math.min(LIM, v))) / (2 * LIM)) * (height - M.t - M.b);
  const line = (m: number[]) => "M" + m.map((v, i) => `${x(i)},${y(v)}`).join("L");
  const band = $derived(
    line(team.mean.map((v, i) => v + team.sd[i])) +
      team.mean
        .map((v, i) => `L${x(i)},${y(v - team.sd[i])}`)
        .reverse()
        .join("") +
      "Z"
  );
  const signed = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);

  // Hover: the game whose line is nearest the pointer at that minute.
  let hover = $state<{ g: number; t: number } | null>(null);
  function move(e: PointerEvent) {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    const t = Math.round(((e.clientX - r.left - M.l) / (width - M.l - M.r)) * 48);
    if (step < 0 || t < 0 || t > 48) return void (hover = null);
    const v = LIM - ((e.clientY - r.top - M.t) / (height - M.t - M.b)) * 2 * LIM;
    let g = 0;
    games.forEach((d, i) => Math.abs(d.m[t] - v) < Math.abs(games[g].m[t] - v) && (g = i));
    hover = { g, t };
  }
  const day = (d: string) =>
    new Date(d + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });

  onMount(() => {
    const s = root.closest<HTMLElement>("[data-scrolly]");
    if (!s) return void (step = 99);
    step = Number(s.dataset.step ?? -1);
    const on = (e: Event) => (step = (e as CustomEvent<number>).detail);
    s.addEventListener("step", on);
    return () => s.removeEventListener("step", on);
  });
</script>

<figure class="ots" bind:this={root} bind:clientWidth={width}>
  <figcaption>
    <div class="cap">{CITY}'s point margin, minute by minute, in each of its {games.length} games, 2025-26</div>
    <div class="key">
      <span><i class="sw" style:background="#b9b9b9"></i>one game</span>
      {#each opener as o}
        <span><i class="sw" style:background={o.color}></i>{day(o.date)} vs {o.opp}</span>
      {/each}
      <span class="later" class:on={step >= 1}><i class="sw" style:background={team.color}></i>average</span>
      <span class="later" class:on={step >= 1}><i class="sw band-sw" style:background={team.color}></i>±1 SD</span>
    </div>
  </figcaption>
  <div class="plot">
    <svg
      {width}
      {height}
      role="img"
      aria-label={`${CITY}'s ${games.length} games in 2025-26, minute by minute. Average lead at the end of regulation ${signed(team.mean[48])}, with a standard deviation of ${team.sd[48]} points.`}
      onpointermove={move}
      onpointerleave={() => (hover = null)}
    >
      {#each [-30, -20, -10, 10, 20, 30] as v}
        <line class="grid" x1={M.l} x2={width - M.r} y1={y(v)} y2={y(v)} />
        <text class="tick" x={M.l - 8} y={y(v)} text-anchor="end" dy="0.32em">{signed(v)}</text>
      {/each}
      {#each [12, 24, 36] as t}
        <line class="grid" x1={x(t)} x2={x(t)} y1={y(LIM)} y2={y(-LIM)} />
      {/each}
      {#each [1, 2, 3, 4] as q}
        <text class="tick" x={x(q * 12 - 6)} y={height - 10} text-anchor="middle">Q{q}</text>
      {/each}
      <line class="zero" x1={M.l} x2={width - M.r} y1={y(0)} y2={y(0)} />
      <text class="tick" x={M.l - 8} y={y(0)} text-anchor="end" dy="0.32em">0</text>

      <g class="summary" class:on={step >= 1}>
        <path class="band" d={band} style:fill={team.color} />
      </g>
      <g class="games" class:on={step >= 0} class:dim={step >= 1}>
        {#each games as g, i}
          {#if !pair.has(g.id)}
            <path d={line(g.m)} pathLength="1" style:--d="{i * 18}ms" />
          {/if}
        {/each}
      </g>
      <g class="pair" class:on={step >= 0} class:dim={step >= 1}>
        {#each games.filter(g => pair.has(g.id)) as g}
          <path d={line(g.m)} stroke={pair.get(g.id)!.color} />
        {/each}
      </g>
      <g class="summary" class:on={step >= 1}>
        <path class="mean" d={line(team.mean)} stroke={team.color} pathLength="1" />
        <text x={x(48) + 8} y={y(team.mean[48])} dy="0.32em" class="lab">average</text>
        <text x={x(48) + 8} y={y(team.mean[48] + team.sd[48])} dy="0.32em" class="lab muted">+1 SD</text>
        <text x={x(48) + 8} y={y(team.mean[48] - team.sd[48])} dy="0.32em" class="lab muted">−1 SD</text>
      </g>

      {#if hover}
        {@const g = games[hover.g]}
        <path d={line(g.m)} class="hl" />
        <circle cx={x(hover.t)} cy={y(g.m[hover.t])} r="4" class="hl-dot" />
      {/if}
    </svg>

    {#if hover}
      {@const g = games[hover.g]}
      <div class="tip" style:left="{x(hover.t)}px" class:flip={hover.t > 30}>
        <div class="tip-head">{day(g.date)} {g.home ? "vs" : "at"} {g.opp}</div>
        <div>
          <b>{g.pts[0] > g.pts[1] ? "W" : "L"} {g.pts[0]}–{g.pts[1]}</b>
          · minute {hover.t}: {signed(g.m[hover.t])}
        </div>
      </div>
    {/if}
  </div>
</figure>

<style>
  .ots {
    margin: 0;
    width: 100%;
    font-size: 14px;
    color: var(--color-foreground);
  }
  figcaption {
    margin: 0 0 0.5rem;
  }
  .cap {
    color: var(--color-muted-foreground);
  }
  .key {
    font-size: 13px;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.9rem;
    margin-top: 0.3rem;
  }
  .key span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .sw {
    display: inline-block;
    width: 12px;
    height: 3px;
    border-radius: 2px;
  }
  .band-sw {
    height: 9px;
    opacity: 0.2;
  }
  .later {
    opacity: 0;
    transition: opacity 0.5s;
  }
  .later.on {
    opacity: 1;
  }
  .plot {
    position: relative;
  }
  svg {
    display: block;
    overflow: visible;
    touch-action: pan-y;
  }
  .grid {
    stroke: #eeeeee;
  }
  .zero {
    stroke: #b5b5b5;
  }
  .tick {
    fill: var(--color-muted-foreground);
    font-size: 13px;
  }
  path {
    fill: none;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  /* The games draw in one after another, in date order. */
  .games path {
    stroke: #b9b9b9;
    stroke-width: 1;
    stroke-opacity: 0.6;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    transition:
      stroke-dashoffset 0.45s linear var(--d),
      stroke-opacity 0.5s;
  }
  .games.on path {
    stroke-dashoffset: 0;
  }
  .games.dim path {
    stroke-opacity: 0.3;
  }
  .pair path {
    stroke-width: 2.25;
    opacity: 0;
    transition: opacity 0.6s 1.6s;
  }
  .pair.on path {
    opacity: 1;
  }
  .pair.dim path {
    opacity: 0.35;
    transition-delay: 0s;
  }
  .summary {
    opacity: 0;
    transition: opacity 0.6s;
  }
  .summary.on {
    opacity: 1;
  }
  .band {
    fill-opacity: 0.14;
    stroke: none;
  }
  .mean {
    stroke-width: 2.75;
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
    transition: stroke-dashoffset 1.4s ease-in-out 0.2s;
  }
  .summary.on .mean {
    stroke-dashoffset: 0;
  }
  .lab {
    fill: var(--color-foreground);
    font-weight: 700;
  }
  .lab.muted {
    fill: var(--color-muted-foreground);
    font-weight: 400;
  }
  .hl {
    stroke: var(--color-foreground);
    stroke-width: 1.75;
  }
  .hl-dot {
    fill: var(--color-foreground);
    stroke: var(--color-background);
    stroke-width: 2;
  }
  .tip {
    position: absolute;
    top: 0;
    transform: translateX(12px);
    pointer-events: none;
    background: var(--color-background);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    padding: 6px 8px;
    white-space: nowrap;
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.06);
  }
  .tip.flip {
    transform: translateX(calc(-100% - 12px));
  }
  .tip-head {
    color: var(--color-muted-foreground);
  }
  @media (prefers-reduced-motion: reduce) {
    .games path,
    .pair path,
    .summary,
    .mean,
    .later {
      transition: none;
    }
  }
</style>
