# Blog migration: Hugo/PaperMod → Astro/AstroPaper

Size: small change. Short design.

## Why
Move the blog to a popular, modern stack with a minimal theme, chosen so a later post can be a polished
scrollytelling story with interactive charts (the NBA point-differential data in `../point-diff-spread`).
Astro lets an `.mdx` post embed interactive components; Hugo can't do that cleanly.

## Approaches
1. **Astro + AstroPaper** (picked). Modern content framework, MDX posts can host interactive components,
   AstroPaper is the minimal PaperMod-like theme (light/dark, search, tags, RSS).
2. Keep Hugo + PaperMod, build the story as a separate Svelte app. Rejected: two projects, story doesn't share the blog's look.
3. SvelteKit. Rejected: best for the story, but no blog theme; we'd build post list/tags/RSS ourselves.

## Goals
- AstroPaper (v7.x, Astro 7) blog at https://arvkevi.github.io with the 3 existing posts, images, and tags.
- Old Pelican URLs keep working: `/Out_of_Core_Genomics.html`, `/parse-gnomAD-genotypes.html`, `/Twilio alerts.html`.
- Push to `master` builds and deploys to GitHub Pages via a GitHub Actions workflow.

## Non-goals
- The NBA scrollytelling post (next project). No Svelte/D3 integrations added yet.
- Visual customization beyond `astro-paper.config.ts` (theme default colors and fonts).
- Comments, analytics.

## Anti-goals
- Broken old links.
- Heavy edits inside the theme's own files that make pulling future AstroPaper updates painful.

## Design
- Start from the AstroPaper template; drop its example posts. Replaces the uncommitted Hugo setup
  (`hugo.toml`, `themes/PaperMod` submodule, `.gitmodules`, `content/`, `static/`, `public/`, `resources/`,
  `.hugo_build.lock`, `.github/workflows/hugo.yaml`). The staged Pelican deletions stay.
- Posts → `src/content/posts/<same slug>.md`, served at `/posts/<slug>/`. Front matter: `date` → `pubDatetime`;
  `categories` folded into `tags`; add the required one-line `description` per post.
- Images: `static/images/` → `public/images/`, so existing `/images/...` links still resolve.
- Config: title "arvkevi's thoughts", description "Data, genomics, and Python, with figures.", author Kevin Arvai,
  socials GitHub + LinkedIn, edit-post link pointing at this repo.
- **Elsewhere page** at `/elsewhere/`, linked in the top nav next to Posts: a hand-kept Markdown list of external
  articles, grouped by site, newest first, each with date and link. Starting list (from the Medium RSS feed and
  realpython.com/team/karvai/):
  - Real Python: "K-Means Clustering in Python: A Practical Guide" (realpython.com/k-means-clustering-python/).
  - Medium (Towards Data Science): "Tune In: Decision Threshold Optimization with scikit-learn's
    TunedThresholdClassifierCV" (2024-05-27); "Five Tips for Contributing to Open Source Software" (2019-10-14);
    "Fine tuning a classifier in scikit-learn" (2018-01-24); "Out of Core Genomics" (2017-12-26, also a post here).
  Links use the URLs from the feed with tracking parameters stripped.
- About page: theme's About kept, holding the site description line until Kevin writes his own.
- Old URLs: small static HTML redirect pages in `public/` (meta refresh + canonical) to the new post URLs.
- Deploy: `.github/workflows/deploy.yml` using `withastro/action` + `actions/deploy-pages` on push to `master`.
- README: local dev, writing a post, deploy.

## Calls made by Claude (correct any)
- **pnpm** as package manager, to match AstroPaper's lockfile and CI (installs pnpm locally).
- Site timezone: theme default UTC (only affects how post dates display).
- External articles live on their own page, not mixed into the post list: no theme edits beyond one nav link,
  and the post list stays the blog's own writing. Mixed-in cards that link out are the alternative.
- The Elsewhere list is kept by hand (Kevin publishes elsewhere a few times a year); no build-time feed fetching.
- Share links trimmed to X, LinkedIn, and email.
- Work happens on a branch; nothing is pushed until Kevin says so.

## Must happen before the first push
GitHub repo Settings → Pages → Source = **GitHub Actions**. The current live site is Pelican output committed to
`master`; if the source is still "Deploy from a branch", pushing would serve the raw Astro source instead of the site.

## Left to the builder
- Exact redirect page markup; verifying `pnpm build` passes and each post, image, code block, tag page,
  search and redirect works in `pnpm preview`.
