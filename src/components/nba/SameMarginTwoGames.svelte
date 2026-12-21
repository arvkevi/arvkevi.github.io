<script lang="ts">
  /**
   * Opening chart: two Boston wins by the same margin, drawn minute by minute.
   * Steps (from the surrounding <Scrolly>): 0 final score only · 1 first game draws ·
   * 2 second game draws · 3+ both games, with each minute's gap between them.
   */
  import { onMount, untrack } from "svelte";
  import { Tween } from "svelte/motion";
  import games from "@/data/nba-shapes/same_margin_two_games.json";

  // The moment each game's label points at: Indiana at the half, Portland after one quarter.
  const NOTES = [
    { at: 24, when: "at the half", below: true },
    { at: 12, when: "after Q1", below: false },
  ];
  const signed = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
  const series = games.map((g, i) => {
    const m = g.score.map(([a, b]) => a - b);
    return { ...g, m, note: { ...NOTES[i], v: m[NOTES[i].at] } };
  });
  const final = series[0].m[48];
  // Root-mean-square gap, the distance the post describes: √(Σ(Aₜ − Bₜ)² / 49)
  const gap = Math.sqrt(series[0].m.reduce((t, a, i) => t + (a - series[1].m[i]) ** 2, 0) / 49);
  const team = "Boston"; // ponytail: both games are Boston's

  let root: HTMLElement;
  let step = $state(-1);
  let width = $state(640);
  const height = $derived(Math.round(Math.min(460, Math.max(300, width * 0.64))));
  const M = { t: 12, r: 44, b: 34, l: 42 };
  const LIM = 32; // y runs -32..+32, leaving room for the labels past ±20
  const x = (t: number) => M.l + (t / 48) * (width - M.l - M.r);
  const y = (v: number) => M.t + ((LIM - v) / (2 * LIM)) * (height - M.t - M.b);

  const reduce =
    typeof window !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const drawn = series.map(() => new Tween(0));
  $effect(() => {
    const s = step;
    untrack(() =>
      drawn.forEach((d, i) => {
        const to = s > i ? 48 : 0;
        d.set(to, { duration: reduce ? 0 : to ? 2600 : 500 });
      })
    );
  });

  const at = (m: number[], p: number) => {
    const k = Math.min(Math.floor(p), 47);
    return m[k] + (m[k + 1] - m[k]) * (p - k);
  };
  function path(m: number[], p: number) {
    const k = Math.floor(p);
    const pts = m.slice(0, k + 1).map((v, i) => `${x(i)},${y(v)}`);
    if (p > k) pts.push(`${x(p)},${y(at(m, p))}`);
    return "M" + pts.join("L");
  }

  // Hover: nearest minute, games already drawn past it.
  let hover = $state<number | null>(null);
  function move(e: PointerEvent) {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    const t = Math.round(((e.clientX - r.left - M.l) / (width - M.l - M.r)) * 48);
    hover = t >= 0 && t <= 48 ? t : null;
  }
  const shown = $derived(
    hover === null ? [] : series.filter((_, i) => drawn[i].current > 0 && drawn[i].current >= hover!)
  );
  const clock = (t: number) =>
    t === 0 ? "Tip-off" : t === 24 ? "Halftime" : t === 48 ? "Final"
      : t % 12 === 0 ? `End of Q${t / 12}`
      : `Q${Math.floor(t / 12) + 1}, ${12 - (t % 12)}:00 left`;
  const day = (d: string) =>
    new Date(d + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

  onMount(() => {
    const s = root.closest<HTMLElement>("[data-scrolly]");
    if (!s) return void (step = 99); // outside a Scrolly: show everything
    step = Number(s.dataset.step ?? -1);
    const on = (e: Event) => (step = (e as CustomEvent<number>).detail);
    s.addEventListener("step", on);
    return () => s.removeEventListener("step", on);
  });
</script>

<figure class="smtg" bind:this={root} bind:clientWidth={width}>
  <figcaption class="cap">{team}'s lead in points, minute by minute</figcaption>
  <div class="plot">
    <svg
      {width}
      {height}
      role="img"
      aria-label={`Two ${team} wins by ${final}. ` +
        series.map(s => `Against ${s.opp_city}, ${team} was ${signed(s.note.v)} ${s.note.when}.`).join(" ")}
      onpointermove={move}
      onpointerleave={() => (hover = null)}
    >
      {#each [-20, -10, 10, 20] as v}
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

      <g class="gaps" class:on={step >= 3}>
        {#each series[0].m as a, t}
          <line x1={x(t)} x2={x(t)} y1={y(a)} y2={y(series[1].m[t])} />
        {/each}
        <text x={x(48)} y={y(-21)} text-anchor="end">
          <tspan>RMS gap</tspan>
          <tspan x={x(48)} dy="1.3em" class="who">{gap.toFixed(1)} points</tspan>
        </text>
      </g>

      {#each series as s, i}
        {@const p = drawn[i].current}
        <g class="game" class:dim={step === 2 && i === 0 && drawn[1].current < 48}>
          {#if p > 0}
            <path d={path(s.m, p)} stroke={s.color} />
          {/if}
          <g class="note" class:on={p >= s.note.at}>
            <circle cx={x(s.note.at)} cy={y(s.note.v)} r="4" fill={s.color} />
            <text x={x(s.note.at)} y={y(s.note.v) + (s.note.below ? 32 : -42)} text-anchor="middle">
              <tspan class="who">vs {s.opp_city}</tspan>
              <tspan x={x(s.note.at)} dy="1.3em">{signed(s.note.v)} {s.note.when}</tspan>
            </text>
          </g>
          {#if p > 0 && p < 48}
            <circle cx={x(p)} cy={y(at(s.m, p))} r="4.5" fill={s.color} class="head" />
          {/if}
        </g>
      {/each}

      <circle class="final" cx={x(48)} cy={y(final)} r="5" />
      <text class="final-label" x={x(48) + 9} y={y(final)} dy="0.32em">{signed(final)}</text>

      {#if shown.length}
        <line class="rule" x1={x(hover!)} x2={x(hover!)} y1={y(LIM)} y2={y(-LIM)} />
        {#each shown as s}
          <circle cx={x(hover!)} cy={y(s.m[hover!])} r="4" fill={s.color} class="head" />
        {/each}
      {/if}
    </svg>

    {#if shown.length}
      <div class="tip" style:left="{x(hover!)}px" class:flip={hover! > 30}>
        <div class="tip-head">{clock(hover!)}</div>
        {#each shown as s}
          <div class="tip-row">
            <span class="sw" style:background={s.color}></span>
            <span>{day(s.date)} vs {s.opp}</span>
            <b>{s.score[hover!][0]}–{s.score[hover!][1]}</b>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</figure>

<style>
  .smtg {
    margin: 0;
    width: 100%;
    font-size: 14px;
    color: var(--color-foreground);
  }
  .cap {
    margin: 0 0 0.5rem;
    color: var(--color-muted-foreground);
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
    stroke-width: 2.75;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .game {
    transition: opacity 0.5s;
  }
  .gaps text {
    fill: var(--color-foreground);
  }
  .gaps line {
    stroke: var(--color-foreground);
    stroke-opacity: 0.22;
  }
  .gaps {
    opacity: 0;
    transition: opacity 0.8s;
  }
  .gaps.on {
    opacity: 1;
  }
  .game.dim {
    opacity: 0.25;
  }
  .head,
  .note circle {
    stroke: var(--color-background);
    stroke-width: 2;
  }
  .note {
    opacity: 0;
    transition: opacity 0.4s;
  }
  .note.on {
    opacity: 1;
  }
  .note text {
    fill: var(--color-foreground);
  }
  .who {
    font-weight: 700;
  }
  .final {
    fill: var(--color-foreground);
    stroke: var(--color-background);
    stroke-width: 2;
  }
  .final-label {
    font-weight: 700;
    fill: var(--color-foreground);
  }
  .rule {
    stroke: var(--color-foreground);
    stroke-opacity: 0.25;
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
    margin-bottom: 2px;
  }
  .tip-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .tip-row b {
    margin-left: auto;
    padding-left: 10px;
  }
  .sw {
    width: 10px;
    height: 3px;
    border-radius: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .game,
    .gaps,
    .note {
      transition: none;
    }
  }
</style>
