<script lang="ts">
  /**
   * How each team won, and how it lost, 2025-26: a butterfly of every team's wins (right) and losses
   * (left), stacked by game shape, teams sorted by record.
   * Steps: 0 bars grow in · 1 OKC's Blowout wins and MIA's one Comeback win · 2 IND's Steady-runaway
   * losses and TOR's Second-half pull-away losses · 3+ everything.
   */
  import { onMount } from "svelte";
  import season from "@/data/nba-shapes/season_2025_26.json";

  // ponytail: the highlights follow the draft's two "noteworthy" paragraphs; change them here if those change
  type Focus = { team: string; side: "W" | "L"; shape: number; label: string };
  const STEPS: Focus[][] = [
    [],
    [
      { team: "OKC", side: "W", shape: 5, label: "16 Blowout wins" },
      { team: "MIA", side: "W", shape: 0, label: "1 Comeback win" },
    ],
    [
      { team: "IND", side: "L", shape: 4, label: "21 Steady-runaway losses" },
      { team: "TOR", side: "L", shape: 2, label: "14 Second-half pull-away losses" },
    ],
  ];

  const shapes = season.shapes;
  const teams = season.teams
    .map(t => {
      const W = Array(6).fill(0);
      const L = Array(6).fill(0);
      for (const g of season.games) {
        const won = g.hp > g.ap ? g.home : g.away;
        const lost = g.hp > g.ap ? g.away : g.home;
        if (won === t.team) W[g.s]++;
        if (lost === t.team) L[g.s]++;
      }
      return { ...t, W, L };
    })
    .sort((a, b) => b.w - b.l - (a.w - a.l) || b.diff - a.diff);

  let root: HTMLElement;
  let step = $state(-1);
  let width = $state(900);
  let vh = $state(860);
  const phone = $derived(width < 560);
  const LABEL = $derived(phone ? 34 : 44); // team-name column
  const TOP = 18; // room for the top row's callout
  const AXIS = 34;
  const row = $derived(
    Math.max(phone ? 11 : 12, Math.min(26, ((phone ? vh * 0.62 - 130 : vh - 32 - 120) - TOP - AXIS) / teams.length))
  );
  const height = $derived(TOP + row * teams.length + AXIS);
  const MAX = 66;
  const cx = $derived(LABEL + (width - LABEL) / 2);
  const per = $derived((width - LABEL) / 2 / MAX); // pixels per game
  const bar = $derived(Math.max(8, row * 0.74));
  const focus = $derived(step >= 0 && step < STEPS.length ? STEPS[step] : []);
  const isFocus = (team: string, side: string, c: number) =>
    focus.some(f => f.team === team && f.side === side && f.shape === c);
  const segs = (counts: number[], side: 1 | -1) => {
    let done = 0;
    return counts.map((v, c) => {
      const x0 = cx + side * done * per;
      done += v;
      const x1 = cx + side * done * per;
      return { c, v, x: Math.min(x0, x1), w: Math.abs(x1 - x0) };
    });
  };
  const FS = $derived(phone ? 10 : 12);
  // A callout sits just above its segment, kept inside the chart's width.
  const callout = (f: Focus, i: number) => {
    const t = teams.findIndex(d => d.team === f.team);
    const s = segs(f.side === "W" ? teams[t].W : teams[t].L, f.side === "W" ? 1 : -1)[f.shape];
    const mid = s.x + s.w / 2;
    const half = (f.label.length * FS * 0.62) / 2;
    const anchor = mid + half > width ? "end" : mid - half < LABEL ? "start" : "middle";
    const x = anchor === "end" ? width : anchor === "start" ? LABEL : mid;
    return { x, y: TOP + t * row + (row - bar) / 2 - 4, anchor, i };
  };

  onMount(() => {
    const resize = () => (vh = window.innerHeight);
    resize();
    addEventListener("resize", resize);
    const s = root.closest<HTMLElement>("[data-scrolly]");
    if (!s) step = 99;
    else step = Number(s.dataset.step ?? -1);
    const on = (e: Event) => (step = (e as CustomEvent<number>).detail);
    s?.addEventListener("step", on);
    return () => {
      removeEventListener("resize", resize);
      s?.removeEventListener("step", on);
    };
  });
</script>

<figure class="sbt" class:phone bind:this={root} bind:clientWidth={width}>
  <figcaption>
    {phone
      ? "2025-26 games by shape: wins right, losses left. Teams sorted by record."
      : "Every 2025-26 game, counted once as the winner's win (right) and once as the loser's loss (left), by its shape. Teams sorted by record."}
  </figcaption>
  <ul class="key">
    {#each shapes as s}
      <li><span style:background={s.color}></span>{s.name}</li>
    {/each}
  </ul>
  <svg
    {width}
    {height}
    role="img"
    aria-label="Wins and losses by game shape for all 30 teams, 2025-26. Oklahoma City won 16 games as Blowouts; Miami won one Comeback in 43 wins; Indiana lost 21 Steady runaways; Toronto lost 14 Second-half pull-aways."
  >
    {#each [-60, -40, -20, 20, 40, 60] as v}
      <line class="grid" x1={cx + v * per} x2={cx + v * per} y1={TOP} y2={TOP + row * teams.length} />
      <text class="tick" x={cx + v * per} y={TOP + row * teams.length + 14} text-anchor="middle">{Math.abs(v)}</text>
    {/each}
    <text class="tick" x={cx - 8} y={height - 2} text-anchor="end">← losses</text>
    <text class="tick" x={cx + 8} y={height - 2}>wins →</text>

    {#each teams as t, i}
      {@const y = TOP + i * row + (row - bar) / 2}
      <text
        class="team"
        class:dim={focus.length > 0 && !focus.some(f => f.team === t.team)}
        style:--c={t.color}
        x={LABEL - 6}
        y={y + bar / 2}
        dy="0.35em"
        text-anchor="end">{t.team}</text
      >
      <g class="row" class:on={step >= 0} style:--d="{i * 25}ms" style:transform-origin="{cx}px 0px">
        {#each [["W", segs(t.W, 1)], ["L", segs(t.L, -1)]] as [side, ss]}
          {#each ss as s}
            {#if s.v > 0}
              {@const hot = isFocus(t.team, side as string, s.c)}
              <rect
                class="seg"
                class:dim={focus.length > 0 && !hot}
                x={s.x}
                {y}
                width={Math.max(0.5, s.w - 1)}
                height={bar}
                fill={shapes[s.c].color}
              >
                <title>{t.team} {t.w}–{t.l}: {s.v} {shapes[s.c].name} {side === "W" ? "wins" : "losses"}</title>
              </rect>
              {#if hot && s.w >= FS * 1.4}
                <text class="num" x={s.x + s.w / 2} y={y + bar / 2} dy="0.35em" text-anchor="middle">{s.v}</text>
              {/if}
            {/if}
          {/each}
        {/each}
      </g>
    {/each}
    <line class="mid" x1={cx} x2={cx} y1={TOP - 4} y2={TOP + row * teams.length} />

    {#key step}
      {#each focus as f, i}
        {@const c = callout(f, i)}
        <text class="callout" x={c.x} y={c.y} text-anchor={c.anchor}>{f.team} · {f.label}</text>
      {/each}
    {/key}
  </svg>
</figure>

<style>
  .sbt {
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
  .key {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1rem;
    margin: 0 0 0.5rem;
    padding: 0;
    list-style: none;
    font-size: 13px;
  }
  .phone .key {
    font-size: 11px;
    gap: 0.15rem 0.7rem;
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
  .grid {
    stroke: var(--color-border);
    stroke-width: 1;
  }
  .mid {
    stroke: var(--color-foreground);
    stroke-width: 1.25;
  }
  .tick {
    font-size: 12px;
    fill: var(--color-muted-foreground);
  }
  /* Team colors; several are near-black, so dark mode lifts every one toward white, keeping its hue. */
  .team {
    font-size: 12px;
    font-weight: 700;
    fill: var(--c);
    transition: opacity 0.4s;
  }
  :global([data-theme="dark"]) .team {
    fill: color-mix(in oklab, var(--c) 55%, white);
  }
  .team.dim {
    opacity: 0.3;
  }
  .phone .team,
  .phone .tick {
    font-size: 10px;
  }
  .row {
    transform: scaleX(0);
    transition: transform 0.9s cubic-bezier(0.65, 0, 0.35, 1) var(--d);
  }
  .row.on {
    transform: scaleX(1);
  }
  .seg {
    transition: opacity 0.4s;
  }
  .seg.dim {
    opacity: 0.18;
  }
  .num {
    font-size: 11px;
    font-weight: 700;
    fill: #fff;
    pointer-events: none;
  }
  .callout {
    font-size: 12px;
    font-weight: 700;
    fill: var(--color-foreground);
    paint-order: stroke;
    stroke: var(--color-background);
    stroke-width: 4px;
    stroke-linejoin: round;
    animation: fade 0.5s 0.3s both;
  }
  .phone .callout {
    font-size: 10px;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .row,
    .seg,
    .team {
      transition: none;
    }
    .callout {
      animation: none;
    }
  }
</style>
