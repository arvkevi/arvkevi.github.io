<!--
Writing conventions (this comment doesn't render):
- One ## heading per act. Rename them freely.
- [chart: name] marks where a chart sits. The names match your figures in game-shapes/figures/.
- Short paragraphs. Start a new one wherever you picture the chart changing; each becomes a scroll step.
- Method notes: a blockquote starting with "How we measured it".
- The question under each heading is from blog/outline.md, as a prompt. Delete it when you write.
-->
If you're a sports fan who has attended a live game, the most frequent question you get from friends and family is "How did the game go?" It's difficult to describe succinctly "how" a game goes since every game ebbs and flows in its own unique way. So, the response usually gets chalked up to a few classics: a comeback, a blowout, or an evenly matched nail-biter.

In a recent podcast, Bill Simmons sparked an idea that resulted in this blog post when he said:
>You know, those **win probability charts** that they have before they show... like the team was here and then it was down here and then it was up. If they did one of those for Andrew Wiggins' career, that graph would be out of control.

— Bill Simmons, *The Bill Simmons Podcast*, [54:21](https://podcasts.happyscribe.com/the-bill-simmons-podcast/an-nba-power-poll-wemby-s-shadow-and-kings-vs)

As soon as I heard this, I had the visual in my head: combining the probability chart and a career. However, I wanted to modify it a bit:
* Teams instead of players
* Point differential as a proxy for win probability
* A season instead of a career

Leagues have been tracking play-by-play data for more than 20 years now, which is long enough to characterize patterns of how teams win over time. So, I pulled 35,525 regular-season NBA games from 1996-97 through the 2025-26 season ([nba_api](https://github.com/swar/nba_api)).
Let's understand an initial visual to build intuition, then we'll scale up and ask more questions of the data.

## Two 8-point wins

<!-- Do two identical wins look alike? -->
Here's how two games unfold that both end with Boston winning by 8 points in the 2025-26 season. Boston beat Indiana 103–95 on December 22, 2025. Boston also beat Portland 102–94 on January 26, 2026.

The games could not have been more different for Boston. Against Indiana, Boston trailed by 9 after one quarter and by 18 at the half, then won by 8.

Against Portland, Boston led by 21 after one quarter and never trailed. Portland chipped away all night, and the lead ended at 8.

Of the 851 pairs of wins by the same team (across all teams) with the same final margin in 2025-26, these two differ the most: the root-mean-square gap between their lines is 22.4 points (see the note under the chart).

[chart: same_margin_two_games]

> The colored line is Boston's score minus the opponent's. An NBA game is 48 minutes long, so each game has 49 data points. I rounded points up to the next minute. To compare two games, I lined up the minutes and took the root-mean-square of the gaps, √(Σ(Aₜ − Bₜ)² / 49). That's the Euclidean distance between the two curves divided by √49 = 7, so it reads in points. It's the same distance metric the clustering uses later to sort games into shapes.

## A season of lines

<!-- What does a whole season look like as lines? -->
Here is every game from Boston's 2025-26 season in one chart. This is the visual I had in my head while listening to the podcast.

It actually doesn't tell you much in isolation. You can see the average and standard deviation for point margin by minute.
[chart: one_team_boston]

The natural next step is to visualize all the team-seasons in the same chart.

Now, we can ask more interesting questions: When do teams build their leads? Miami went up early: +2.4 points on average after the first quarter, then nothing over the last three (−0.1). Cleveland was the reverse: +0.8 at the half, then +3.5 in the second half.

The Knicks and the Lakers both went 53–29, but New York outscored opponents by 6.3 points a game and Los Angeles by only 1.8. How do two teams with the same record get there so differently?

Charlotte had the opposite season. It outscored opponents by 4.8 points a game, nearly three times the Lakers' margin, and finished 44–38. Close games are one clue: the Lakers went 11–4 in games decided by 5 points or fewer, and Charlotte went 5–11.

These are interesting visuals and stats, but we can do more with the data by aggregating all the games for the season.

[chart: team_small_multiples]

## Six ways an NBA game unfolds

<!-- What kinds of games are there? -->
Each team's margin was admittedly noisy to visualize for an entire season. At first glance, every team across 2025-26 looks even noisier, like a gray blob. However, I wanted to take it a step further and use the margin lines from all 35,525 games from every season (back to 1996) to cluster how games unfold.

Remember, each game is represented as a list of 49 numbers: the winner's lead at every minute mark, from the winner's side, so a rising line means the winner pulling away. Then I used k-means to group games whose lines stay close minute by minute, using the same distance metric as the two Boston games. When k=6, some clear, intuitive patterns emerge.

Boston's two 8-point wins from the top land in different shapes: the Indiana game is a Comeback, and the Portland game is an Early lead, held.

[chart: game_shapes]

> I fit k-means using scikit-learn (k = 6, 20 random starts) once on all 35,525 games from 30 seasons, not just 2025-26, then froze the six center curves. Curves cover regulation only, so overtime games end tied at minute 48. Every game, in any season, was then assigned to the nearest curve center by squared Euclidean distance.

### Why six

Six game shapes felt the most intuitively explainable to me. I didn't use silhouette score or sum of squared error because those said to choose k=2 with a typical decay. It becomes more obvious when you look at what neighboring values of k generate.

At k=4, second-half pull-away and early lead disappear.

At k=5, steady runaway disappears.

I ended up sticking with k=6 for the remainder of the post.

At k=7, early lead splits into two sub-clusters.

Finally, at k=8, close all game and second-half pull-away show some nuance.

These shapes all feel like games I've seen before. Don't get lost in the choice of k; it was convenient for the story. There are a bunch of follow-on analyses you could do at different k.

I was most surprised to see that 20% of games in the last 30 years have been second-half pull-aways. What happens in the locker room? Coaching? No rest after a back-to-back? It's not the back-to-back: I compared 10,574 games where one team was rested and the other was on night two of a back-to-back to 22,325 games where both teams were rested (b2b=19.8%, expected 19.7%, z=0.2).

[chart: shapes_by_k]

## How each team won, and how it lost

<!-- How did each team win, and how did it lose? -->
Equipped with our game shape assignments, we can now visualize how many of each game type teams played.

Oklahoma City had 16 blowout victories. That tied them with the 2021-22 Grizzlies for the most of any team in the last 30 seasons. When you adjust the point margins for today's higher scoring, five teams also had 16 blowouts, including the 2016-17 Warriors (one of my favorite NBA seasons). Also interesting from last year, Miami only had one comeback out of its 43 wins, the fewest of any .500-or-better team in the last 30 seasons.

Indiana lost 21 steady runaways, more than any team in 30 seasons, with or without the scoring adjustment. Another team that stood out relative to the rest of the league was Toronto. They had a winning record, but 14 of their 36 losses were second-half pull-aways: 39%, against 20% across the league. I feel like they win the "most frustrated fanbase" award for last year.

[chart: shapes_by_team]

## The most lopsided NBA season

<!-- Was this a good season to watch, and has the game changed? -->

Those were 30 teams' seasons. Adding up all 1,229 games into one bar, we can compare the breakdown of game types across the last 30 seasons. Last year, about a third of the games (34%) stayed in doubt (comeback or close all game). Nearly another third (31%) were steady runaways or blowouts.

Line it up with the 29 seasons before it, and 2025-26 was an outlier because it had the most steady runaways and blowouts of any season since 1996-97, as well as the fewest games in doubt. It looks like a trend. Blowouts went from 6% of games in the first five seasons (1996-2001) to 11% in the last five (2021-2026).

But scoring went up over those 30 years, from 194 points a game to 231. If you assume that more points means bigger margins, then we should scale every season's margins to today's scoring. The trend disappears: steady runaways and blowouts were 28% of games in the first five seasons and 28% in the last five. 2025-26 still has the most of any season, raw or scaled. That fits the narrative from last year, which resulted in new [tanking rules](https://www.nba.com/news/nba-board-governors-approve-new-draft-lottery-system).

It's too early to tell if this season is going to buck the trend. The last bar is 2026-27's first 398 games: 26% steady runaways or blowouts (27% scaled), against 31% for last season. But last season looked the same in December: its first 398 games were 27%, and the other 831 were 34%, the biggest late-season jump of the 30 seasons, raw or scaled. The real test comes later in the season once more teams playoffs hopes diminish.

[chart: shape_mix_by_season]

> Scaled to 2025-26 scoring: every margin in a season is multiplied by 231 divided by that season's points per game (both teams), then each game is sorted again into the nearest of the six frozen shapes. It assumes margins grow in proportion to scoring, so it's a rough correction. 2026-27 is its first 398 games, through December 17, scaled by its points per game so far (225).

## NFL comparison
The previous figure got me thinking about the ratio of close games to blowouts as a rough proxy for league parity or entertainment factor. Going back to 1999, I pulled 6,936 games' worth of play-by-play data from the NFL ([nflverse](https://github.com/nflverse)).

I ran the same clustering and found that approximately similar patterns hold up. I think you could argue k=8 is more interesting for the NFL. At k=8, close all game and steady runaway each split into two sub-clusters that tell different stories. But for the purposes of drawing comparisons across leagues, let's use k=6.

[chart: nfl_shapes_by_k]

Here's the NFL's 2025 season as one bar. 41% of games stayed in doubt (comeback or close all game), against 34% in the NBA's 2025-26. 23% were steady runaways or blowouts, against 31%. That's four close-all-game finishes for every blowout in the NFL, and fewer than one and a half in the NBA.

Over 27 seasons, the NFL's breakdown was pretty consistent. No shape gained or lost more than 1.5 points of share between the first five seasons (1999–2003) and the last five (2021–2025), while in the NBA, blowouts alone gained almost 5, as we saw above.

Like the NBA, NFL scoring rose too, from 42 points a game in 1999 to 46 in 2025, an 11% rise against the NBA's 19%. Scaled to 2025 scoring, still no shape moved more than 3 points. With about 256 games a season, the NFL's breakdown changes from year to year about as much as random draws would (chi-square test across the 27 seasons: p = 0.92, or 0.66 scaled). The NBA's roughly 1,200 games a season are enough to show real differences between seasons, and 2025-26 was one (chi-square test of 2025-26 against the other 29 seasons: p < 0.001, or p = 0.002 scaled). I also sampled every NBA season down to the NFL's 256 games, and the NBA's raw differences still show up in 9 of 10 random samples; scaled, in only 1 in 4.

[chart: nfl_shape_mix_by_season]

> The NFL's point margin clusters are fit on the 6,921 decided games (no ties) from 1999 to 2025. Scaled to 2025 scoring: every margin in a season is multiplied by 46.0 divided by that season's points per game.

## Thanks
A few things I'm taking away:

- NBA games can fall into one of six shapes.
- 2025-26 was the most lopsided NBA season in 30 years, even after adjusting for higher scoring.
- The long-run rise in blowouts is mostly just more points. Scale for scoring and it flattens out.
- NFL games stay in doubt more often (about four close games for every blowout, against 1.4 in the NBA), and that mix has barely moved since 1999.

Thanks for reading! It was fun to start with a thought, grab the minimal data necessary to plot the vision, then ask questions of the data. I was surprised by how much I learned from play-by-play data alone.
You can find the code to re-create the analysis and the data on [GitHub](https://github.com/arvkevi/game-shapes).
