<script lang="ts">
  /**
   * Every team's season, one panel each, sorted by point differential: its games (grey), average
   * margin (team color) and ±1 standard-deviation band. Sized to fill the screen's height.
   * Steps: 0 panels appear · 1 when teams build leads: MIA's first quarter, CLE's second half shaded ·
   * 2 same record, different margins: NYK and LAL lines redraw to a points-a-game label ·
   * 3 close games (decided by 5 or fewer) draw in for LAL and CHA, with each record · 4+ all teams.
   */
  import { onMount } from "svelte";
  import season from "@/data/nba-shapes/season_2025_26.json";

  // ponytail: the steps follow the draft's questions; change them here if the questions change
  type Kind = "when" | "diff" | "close";
  const STEPS: ({ teams: string[]; kind: Kind } | null)[] = [
    null,
    { teams: ["MIA", "CLE"], kind: "when" },
    { teams: ["NYK", "LAL"], kind: "diff" },
    { teams: ["LAL", "CHA"], kind: "close" },
  ];
  // The stretch where each team built its lead, for the "when" step: from, to (minutes), name.
  const WHEN: Record<string, [number, number, string, string]> = {
    MIA: [0, 12, "1st quarter", "Q1"],
    CLE: [24, 48, "2nd half", "2nd half"],
  };
  const CLOSE = 5; // a close game: decided by this many points or fewer (overtime included)

  const teams = season.teams.map(t => {
    const games = season.games
      .filter(g => g.home === t.team || g.away === t.team)
      .map(g => (g.home === t.team ? { m: g.m, f: g.hp - g.ap } : { m: g.m.map(v => -v), f: g.ap - g.hp }));
    const close = games.filter(g => Math.abs(g.f) <= CLOSE);
    return { ...t, games, close, closeW: close.filter(g => g.f > 0).length, closeL: close.filter(g => g.f < 0).length };
  });

  let root: HTMLElement;
  let step = $state(-1);
  let width = $state(900);
  let vh = $state(860);
  const phone = $derived(width < 560);
  const cols = $derived(phone ? 5 : 6);
  const rows = $derived(Math.ceil(teams.length / cols));
  const GAP = $derived(phone ? 8 : 14);
  const TITLE = $derived(phone ? 16 : 20);
  const pw = $derived((width - GAP * (cols - 1)) / cols);
  // Fill the height the chart has: the pinned box on phones, the screen on desktop (less the caption).
  const avail = $derived((phone ? vh * 0.62 - 84 : vh - 32 - 52) / rows - TITLE - GAP);
  const ph = $derived(Math.round(Math.max(40, Math.min(pw * 0.95, avail))));
  const height = $derived(rows * (TITLE + ph + GAP));
  const LIM = 30;
  const x = (t: number) => (t / 48) * pw;
  const y = (v: number) => TITLE + ((LIM - Math.max(-LIM, Math.min(LIM, v))) / (2 * LIM)) * ph;
  const line = (m: number[]) => "M" + m.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("L");
  const band = (t: (typeof teams)[number]) =>
    line(t.mean.map((v, i) => v + t.sd[i])) +
    t.mean
      .map((v, i) => `L${x(i).toFixed(1)},${y(v - t.sd[i]).toFixed(1)}`)
      .reverse()
      .join("") +
    "Z";
  const cur = $derived(step >= 0 && step < STEPS.length ? STEPS[step] : null);
  const kind = (team: string) => (cur?.teams.includes(team) ? cur.kind : null);
  const signed = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1);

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

<figure class="tsm" class:phone bind:this={root} bind:clientWidth={width}>
  <figcaption class:on={step >= 0}>
    Each team's 2025-26 games (grey), average point margin (color) and ±1 SD (band), minute by minute.
    Sorted by point differential; every panel runs from −{LIM} to +{LIM} points.
  </figcaption>
  <svg
    {width}
    {height}
    role="img"
    aria-label="Thirty small charts, one per team, of every 2025-26 game's margin by minute, sorted by point differential from Oklahoma City to Washington."
  >
    {#each teams as t, i}
      {@const k = kind(t.team)}
      <g
        class="panel"
        class:on={step >= 0}
        class:dim={cur && !cur.teams.includes(t.team)}
        style:--d="{i * 35}ms"
        transform="translate({(i % cols) * (pw + GAP)},{Math.floor(i / cols) * (TITLE + ph + GAP)})"
      >
        <title>{t.team} {t.w}–{t.l}, {signed(t.diff)} points a game</title>
        <text class="team" x="0" y={TITLE - 6}>{t.team}</text>
        <text class="rec" x={pw} y={TITLE - 6} text-anchor="end">{t.w}–{t.l}</text>
        {#each [12, 24, 36] as q}
          <line class="qtr" x1={x(q)} x2={x(q)} y1={TITLE} y2={TITLE + ph} />
        {/each}
        <line class="zero" x1="0" x2={pw} y1={y(0)} y2={y(0)} />
        {#if i === 0}
          <!-- The scale, once: every panel shares it. -->
          <text class="tick" x="3" y={TITLE + 10}>+{LIM} pts</text>
          <text class="tick" x="3" y={TITLE + ph - 3}>−{LIM}</text>
        {/if}
        {#if !phone && Math.floor(i / cols) === rows - 1}
          {#each ["Q1", "Q2", "Q3", "Q4"] as q, n}
            <text class="tick" x={x(6 + 12 * n)} y={TITLE + ph + 11} text-anchor="middle">{q}</text>
          {/each}
        {/if}
        {#if k === "when"}
          {@const [a, b] = WHEN[t.team]}
          {#key step}<rect class="shade pop" x={x(a)} y={TITLE} width={x(b) - x(a)} height={ph} style:fill={t.color} />{/key}
        {/if}
        <path class="games" d={t.games.map(g => line(g.m)).join("")} />
        <path class="band" class:quiet={k === "close"} d={band(t)} style:fill={t.color} />
        {#if k === "close"}
          {#key step}
            {#each t.close as g}
              <path class="close draw" pathLength="1" d={line(g.m)} style:stroke={g.f > 0 ? t.color : "#4a4a4a"} />
            {/each}
          {/key}
        {/if}
        {#if k === "when" || k === "diff"}
          {#key step}<path class="mean draw" pathLength="1" d={line(t.mean)} stroke={t.color} />{/key}
        {:else}
          <path class="mean" class:quiet={k === "close"} d={line(t.mean)} stroke={t.color} />
        {/if}
        {#key step}
          {#if k === "when"}
            {@const [a, b, name, short] = WHEN[t.team]}
            <!-- Kept inside the panel: from the left edge for an early stretch, from the right for a late one. -->
            <text class="lab late" x={a === 0 ? 4 : x(b) - 4} y={TITLE + 15} text-anchor={a === 0 ? "start" : "end"}
              >{phone ? short : name} {signed(t.mean[b] - t.mean[a])}</text
            >
          {:else if k === "diff"}
            <circle class="late" cx={x(48)} cy={y(t.mean[48])} r="3.5" style:fill={t.color} />
            <text class="lab late" x={x(48) - 4} y={y(t.mean[48]) - 10} text-anchor="end">{signed(t.diff)}{phone ? "/g" : " a game"}</text>
          {:else if k === "close"}
            <text class="lab late" x="4" y={TITLE + 15}>{phone ? "close" : "close games"} {t.closeW}–{t.closeL}</text>
          {/if}
        {/key}
      </g>
    {/each}
  </svg>
</figure>

<style>
  .tsm {
    margin: 0;
    width: 100%;
    font-size: 14px;
    color: var(--color-foreground);
  }
  figcaption {
    margin: 0 0 0.75rem;
    color: var(--color-muted-foreground);
    line-height: 1.4;
    opacity: 0; /* appears with the panels, so it can't pass for the previous chart's caption */
    transition: opacity 0.5s;
  }
  figcaption.on {
    opacity: 1;
  }
  .phone figcaption {
    font-size: 12px;
  }
  svg {
    display: block;
    overflow: visible;
  }
  .panel {
    opacity: 0;
    transition: opacity 0.5s var(--d);
  }
  .panel.on {
    opacity: 1;
  }
  .panel.on.dim {
    opacity: 0.15;
    transition-delay: 0s;
  }
  .team {
    font-size: 14px;
    font-weight: 700;
    fill: var(--color-foreground);
  }
  .rec {
    font-size: 13px;
    fill: var(--color-muted-foreground);
  }
  .phone .team {
    font-size: 12px;
  }
  .phone .rec {
    font-size: 10.5px;
  }
  .qtr {
    stroke: #f0f0f0;
  }
  .tick {
    font-size: 10px;
    fill: var(--color-muted-foreground);
    paint-order: stroke;
    stroke: var(--color-background);
    stroke-width: 3px;
  }
  .phone .tick {
    font-size: 9px;
  }
  .zero {
    stroke: #b5b5b5;
    stroke-width: 0.75;
  }
  path {
    fill: none;
    stroke-linejoin: round;
  }
  .games {
    stroke: #b9b9b9;
    stroke-width: 0.5;
    stroke-opacity: 0.35;
  }
  .band {
    fill-opacity: 0.18;
    stroke: none;
  }
  .mean {
    stroke-width: 2.25;
  }
  .phone .mean {
    stroke-width: 1.75;
  }
  .shade {
    fill-opacity: 0.14;
  }
  .quiet {
    opacity: 0.25;
  }
  .close {
    fill: none;
    stroke-width: 1.5;
    stroke-opacity: 0.85;
  }
  .phone .close {
    stroke-width: 1;
  }
  .lab {
    font-size: 13px;
    font-weight: 700;
    fill: var(--color-foreground);
    paint-order: stroke;
    stroke: var(--color-background);
    stroke-width: 3px;
    stroke-linejoin: round;
  }
  .phone .lab {
    font-size: 10.5px;
  }
  /* Each step replays: lines draw in, then the labels appear. */
  .draw {
    stroke-dasharray: 1;
    animation: draw 1.3s ease-in-out both;
  }
  .pop {
    animation: pop 0.6s ease both;
  }
  .late {
    animation: pop 0.5s ease 1.1s both;
  }
  @keyframes draw {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes pop {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    figcaption,
    .panel {
      transition: none;
    }
    .draw,
    .pop,
    .late {
      animation: none;
    }
  }
</style>
