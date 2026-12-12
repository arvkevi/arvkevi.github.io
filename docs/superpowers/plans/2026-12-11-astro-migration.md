# Astro/AstroPaper Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the uncommitted Hugo/PaperMod setup with an AstroPaper blog titled "arvkevi's thoughts", holding the 3 existing posts, an Elsewhere page of external articles, redirects from old Pelican URLs, and a GitHub Pages deploy workflow.

**Architecture:** Copy AstroPaper v7.2.1 into the repo root and configure it through `astro-paper.config.ts`. Posts are Markdown in `src/content/posts/`. Static redirect pages and images live in `public/`. One dependency-free Node script, `scripts/check-dist.mjs`, asserts the built `dist/` has every page this plan promises; it runs at the end of `pnpm build`, so it guards local builds and CI alike.

**Tech Stack:** Astro 7 (via AstroPaper v7.2.1), Tailwind 4, pagefind, pnpm 11, Node ≥ 22.23.4 (local is 26.7.0), GitHub Actions (`withastro/action@v6`, `actions/deploy-pages@v5`).

**Spec:** `docs/superpowers/specs/2026-12-11-astro-migration-design.md`

## Global Constraints

- Site title exactly `arvkevi's thoughts`; description `Data, genomics, and Python, with figures.`; author `Kevin Arvai`; site URL `https://arvkevi.github.io/`.
- Socials: GitHub `https://github.com/arvkevi`, LinkedIn `https://www.linkedin.com/in/kevinarvai`.
- Share links: X, LinkedIn, mail only. (The theme ships no LinkedIn share entry; use `{ name: "linkedin", url: "https://www.linkedin.com/sharing/share-offsite/?url=" }`, reusing the existing `linkedin.svg` icon.)
- Edit-post link: `https://github.com/arvkevi/arvkevi.github.io/edit/master/`.
- Timezone: leave the theme default (`UTC`); remove the template's `Asia/Bangkok`.
- Post URLs: `/posts/out-of-core-genomics/`, `/posts/parsing-gnomad-genotype-arrays/`, `/posts/twilio-alerts-on-code-execution/`.
- Old URLs to redirect: `/Out_of_Core_Genomics.html`, `/parse-gnomAD-genotypes.html`, `/Twilio alerts.html` (literal space in the filename).
- Minimal edits to theme files: the only theme files touched are `astro-paper.config.ts`, `package.json` (build script), `src/components/Header.astro` (one nav item), `src/content/pages/about.md`.
- Package manager pnpm, using the template's `pnpm-lock.yaml` and `pnpm-workspace.yaml` unchanged.
- Everything happens on branch `astro`. Commit locally; never push.

## Review Focus

1. **Old link with a space** (`/Twilio alerts.html`): someone following an old link expects the Twilio post. Task 2's check asserts `dist/Twilio alerts.html` exists and points at `/posts/twilio-alerts-on-code-execution/`.
2. **Apostrophe in the title**: Astro HTML-escapes `'` as `&#39;`, so a naive string check for `arvkevi's thoughts` fails even when the page is right. Task 1's check accepts either form.
3. **Images in ported posts**: readers expect the 5 screenshots and figures to load. Task 2's check asserts each `/images/...` file referenced by a post exists in `dist/images/`.
4. **Redirect targets that 404**: if a post slug ever changes, the redirect pages silently break. Task 2's check asserts every redirect's target page exists in `dist/`.
5. **Tracking parameters in external links**: Medium feed links carry `?source=rss...`. Task 3's check asserts the Elsewhere page contains no `source=rss`.

---

### Task 1: AstroPaper scaffold, configured, building clean

**Files:**
- Delete: `hugo.toml`, `.hugo_build.lock`, `.gitmodules`, `themes/PaperMod` (submodule), `.github/workflows/hugo.yaml`, `public/` (Hugo build output), `resources/`
- Create: everything from the AstroPaper v7.2.1 template except `.git/`, `.github/`, `README.md`, `CHANGELOG.md`, `Dockerfile`, `.dockerignore`, `compose.yaml`, `cz.yaml`, `AstroPaper-lighthouse-score.svg`. Keep `LICENSE` (MIT attribution).
- Delete after copy: everything under `src/content/posts/` (template example posts, including `_releases/`, `_color-schemes/`, `examples/`)
- Modify: `astro-paper.config.ts`, `package.json` (`build` script)
- Create: `scripts/check-dist.mjs`
- Leave alone for Task 2: `content/`, `static/`

**Interfaces:**
- Produces: `scripts/check-dist.mjs` holding a `checks` array of `[relativePathInDist, RegExp | null, { absent: true }?]`. `null` means "file must exist"; a RegExp must match the file's text; with the optional third element `{ absent: true }` the RegExp must NOT match. The script prints every failure and exits 1 if any failed, else prints `check-dist: N checks passed`. Later tasks only append entries to `checks`.

- [ ] **Step 1: Create the branch and remove Hugo**

```bash
git switch -c astro
git rm -f themes/PaperMod .gitmodules
rm -rf .git/modules/themes
rm -rf hugo.toml .hugo_build.lock public resources .github/workflows/hugo.yaml
```

Expected: `git status` shows the Pelican deletions still staged, no `themes/` or `.gitmodules`, and `content/`, `static/`, `docs/` still present.

- [ ] **Step 2: Copy the template**

```bash
T=/private/tmp/claude-501/s/745658589417/scratchpad/astro-paper-v7.2.1
git clone -q --depth 1 --branch v7.2.1 https://github.com/satnaing/astro-paper.git "$T"
rsync -a --exclude .git --exclude .github --exclude README.md --exclude CHANGELOG.md --exclude Dockerfile \
  --exclude .dockerignore --exclude compose.yaml --exclude cz.yaml --exclude AstroPaper-lighthouse-score.svg "$T"/ ./
rm -rf src/content/posts/*
```

- [ ] **Step 3: Install pnpm and dependencies**

Run: `npm i -g pnpm@11 && pnpm install --frozen-lockfile`
Expected: install finishes with no lockfile error.

- [ ] **Step 4: Write the failing check**

`scripts/check-dist.mjs`: reads each entry from `dist/` with `node:fs` and applies it as described in Interfaces. Initial entries:

```js
const checks = [
  ["index.html", /<title>arvkevi(&#39;|')s thoughts<\/title>/],
  ["index.html", /Data, genomics, and Python, with figures\./],
  ["rss.xml", /arvkevi(&#39;|&apos;|')s thoughts/],
  ["pagefind/pagefind.js", null],
];
```

Run: `node scripts/check-dist.mjs`
Expected: FAIL, exit 1 (no `dist/` yet).

- [ ] **Step 5: Configure the site**

Set `astro-paper.config.ts` to the Global Constraints values (site, socials, shareLinks, editPost). Delete the `timezone` line. Keep every `features` default otherwise. Append ` && node scripts/check-dist.mjs` to the end of the `build` script in `package.json`.

- [ ] **Step 6: Build**

Run: `pnpm build`
Expected: `astro check` reports 0 errors, the build completes, and the last line is `check-dist: 4 checks passed`. If the home `<title>` is just the site title with a different shape (for example a suffix), adjust the first regex to the real markup and note it in the commit message.

- [ ] **Step 7: Commit**

```bash
git add -A -- . ':!content' ':!static'
git commit -m "Replace Hugo with AstroPaper v7.2.1"
```

---

### Task 2: Port posts, images, and old-URL redirects

**Files:**
- Move: `content/posts/*.md` → `src/content/posts/` (same filenames); `static/images/*` → `public/images/`
- Delete: `content/` (only `content/search.md` remains, which was Hugo-only), `static/`
- Create: `public/Out_of_Core_Genomics.html`, `public/parse-gnomAD-genotypes.html`, `public/Twilio alerts.html`
- Modify: `scripts/check-dist.mjs` (append checks)

**Interfaces:**
- Consumes: `checks` array from Task 1.

- [ ] **Step 1: Append the failing checks**

```js
["posts/out-of-core-genomics/index.html", /Out of Core Genomics/],
["posts/parsing-gnomad-genotype-arrays/index.html", /Exploring genotype arrays in gnomAD \.vcf files/],
["posts/twilio-alerts-on-code-execution/index.html", /Twilio message alerts on code execution/],
["images/23andMe_raw.JPG", null],
["images/dask-parquet-query.jpg", null],
["images/out-of-core-genomics-fig1.png", null],
["images/twilio_signup.JPG", null],
["images/twilio_auth.JPG", null],
["Out_of_Core_Genomics.html", /url=\/posts\/out-of-core-genomics\//],
["parse-gnomAD-genotypes.html", /url=\/posts\/parsing-gnomad-genotype-arrays\//],
["Twilio alerts.html", /url=\/posts\/twilio-alerts-on-code-execution\//],
["tags/bioinformatics/index.html", null],
["tags/lifehack/index.html", null],
```

Also add one check (a loop after the array, or computed entries) asserting that for each of the 3 redirect files, the path in its `url=` exists as `<path>index.html` in `dist/`.

Run: `pnpm build`
Expected: FAIL, with the new entries listed as failures.

- [ ] **Step 2: Move posts and images**

```bash
mkdir -p public/images
mv content/posts/*.md src/content/posts/
mv static/images/* public/images/
rm -rf content static
```

- [ ] **Step 3: Rewrite each post's front matter**

Bodies stay byte-for-byte unchanged. Front matter: `date` → `pubDatetime`; drop `aliases` and `categories`; add `description` (exact copy below). Tags:

| File | pubDatetime | tags | description |
|---|---|---|---|
| `out-of-core-genomics.md` | 2017-01-27 | python, dask, parquet, genomics, bioinformatics | `Querying thousands of 23andMe genotype files from openSNP that don't fit in memory, with dask and parquet.` |
| `parsing-gnomad-genotype-arrays.md` | 2017-07-07 | python, genetics, genomics, bioinformatics | `A pure-Python way to label the genotype count arrays in gnomAD .vcf files, multiallelic sites included.` |
| `twilio-alerts-on-code-execution.md` | 2017-03-22 | python, twilio, tips, lifehack | `Text yourself when a long-running script or notebook cell finishes, using Twilio.` |

(`lifehack` comes from the Twilio post's old category; the other two posts' category `bioinformatics` is already a tag.)

- [ ] **Step 4: Create the 3 redirect pages**

Each file is this template with `SLUG` filled in:

```html
<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Moved</title>
<link rel="canonical" href="https://arvkevi.github.io/posts/SLUG/">
<meta http-equiv="refresh" content="0; url=/posts/SLUG/">
</head><body><a href="/posts/SLUG/">This post has moved.</a></body></html>
```

- [ ] **Step 5: Build**

Run: `pnpm build`
Expected: `check-dist: 20 checks passed` (4 from Task 1, 13 entries above, 3 redirect-target checks).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "Port posts, images and old Pelican URLs"
```

---

### Task 3: Elsewhere page, nav link, About page

**Files:**
- Create: `src/content/pages/elsewhere.md`, `src/pages/elsewhere.astro`
- Modify: `src/components/Header.astro` (one `<li>` after the Posts item), `src/content/pages/about.md`, `scripts/check-dist.mjs`

**Interfaces:**
- Consumes: `checks` array from Task 1.

- [ ] **Step 1: Append the failing checks**

```js
["elsewhere/index.html", /realpython\.com\/k-means-clustering-python\//],
["elsewhere/index.html", /tune-in-decision-threshold-optimization-with-scikit-learns-tunedthresholdclassifiercv-7de558a2cf58/],
["elsewhere/index.html", /five-tips-for-contributing-to-open-source-software-8fd3d6f5606f/],
["elsewhere/index.html", /fine-tuning-a-classifier-in-scikit-learn-66e048c21e65/],
["elsewhere/index.html", /out-of-core-genomics-8aa5ef487d1e/],
["index.html", /href="\/elsewhere\/?"/],
["about/index.html", /Data, genomics, and Python, with figures\./],
```

Plus two `{ absent: true }` checks: `["elsewhere/index.html", /source=rss/, { absent: true }]` and `["about/index.html", /AstroPaper/, { absent: true }]` (the template's About copy is gone).

Run: `pnpm build`
Expected: FAIL on the new entries.

- [ ] **Step 2: Write `src/content/pages/elsewhere.md`**

Front matter: `title: "Elsewhere"`, `description: "Articles I've written for Real Python and Medium."`. Body: one `## Real Python` and one `## Medium` section, newest first. Each item is `- [Title](url), Mon YYYY`. The Real Python item has no date. "Out of Core Genomics" on Medium gets ` (also [here](/posts/out-of-core-genomics/))`. Titles and URLs:

- Real Python: K-Means Clustering in Python: A Practical Guide: `https://realpython.com/k-means-clustering-python/`
- Medium:
  - Tune In: Decision Threshold Optimization with scikit-learn's TunedThresholdClassifierCV, May 2024: `https://medium.com/data-science/tune-in-decision-threshold-optimization-with-scikit-learns-tunedthresholdclassifiercv-7de558a2cf58`
  - Five Tips for Contributing to Open Source Software, Oct 2019: `https://medium.com/data-science/five-tips-for-contributing-to-open-source-software-8fd3d6f5606f`
  - Fine tuning a classifier in scikit-learn, Jan 2018: `https://medium.com/data-science/fine-tuning-a-classifier-in-scikit-learn-66e048c21e65`
  - Out of Core Genomics, Dec 2017: `https://medium.com/data-science/out-of-core-genomics-8aa5ef487d1e`

- [ ] **Step 3: Create `src/pages/elsewhere.astro`**

Copy of `src/pages/about.astro` with `getEntry("pages", "elsewhere")`, its own variable name, and its own error message naming `elsewhere.md`.

- [ ] **Step 4: Add the nav item**

In `src/components/Header.astro`, directly after the Posts `<li>`, add an `<li class="col-span-2">` with the same `<a>` shape: `href={getRelativeLocaleUrl(locale, "elsewhere")}`, `class:list={{ "active-nav": isActive("/elsewhere") }}`, label text `Elsewhere` (literal, no i18n key).

- [ ] **Step 5: Replace `src/content/pages/about.md`**

Front matter: `title: "About"`, `description: "About this blog."`. Body is one line: `Data, genomics, and Python, with figures.`

- [ ] **Step 6: Build**

Run: `pnpm build`
Expected: `check-dist: 29 checks passed`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "Add Elsewhere page and About text"
```

---

### Task 4: Deploy workflow, README, final check in the browser

**Files:**
- Create: `.github/workflows/deploy.yml`, `README.md` (rewrite)

- [ ] **Step 1: Write `.github/workflows/deploy.yml`**

Triggers: `push` to `master`, `workflow_dispatch`. Permissions: `contents: read`, `pages: write`, `id-token: write`. Concurrency group `pages`, `cancel-in-progress: false`. Job `build`: `actions/checkout@v7`, then `withastro/action@v6` with `node-version: 24`. The action detects pnpm from the lockfile and runs `pnpm build`, so `check-dist` gates every deploy. Job `deploy`: `needs: build`, environment `github-pages` with `url: ${{ steps.deployment.outputs.page_url }}`, step `actions/deploy-pages@v5` with `id: deployment`.

Run: `ruby -ryaml -e 'YAML.load_file(".github/workflows/deploy.yml"); puts "ok"'`
Expected: `ok`

- [ ] **Step 2: Rewrite `README.md`**

Sections:
- Title line: `arvkevi's thoughts`, built with Astro and the AstroPaper theme.
- Local development: `npm i -g pnpm` (once), `pnpm install`, `pnpm dev` (http://localhost:4321), `pnpm build` (runs `scripts/check-dist.mjs`).
- Writing a post: create `src/content/posts/<slug>.md` with required front matter `title`, `pubDatetime`, `description`, `tags`. Images go in `public/images/`, referenced as `/images/name.png`.
- Adding an external article: edit `src/content/pages/elsewhere.md`.
- Deploy: push to `master` runs `.github/workflows/deploy.yml`. One-time setup: Settings → Pages → Source = GitHub Actions.

- [ ] **Step 3: Check it in the browser**

Run: `pnpm build && pnpm preview`, then open http://localhost:4321 and confirm by eye:
- Home shows `arvkevi's thoughts`, the 3 posts, and nav Posts, Elsewhere, Tags, About, plus the archive and search icons.
- Each post shows its images and highlighted code blocks, in light and dark mode.
- `/Twilio%20alerts.html` lands on the Twilio post.
- Search finds "dask".
- At a narrow (mobile) width, the nav menu opens and Elsewhere is in it.

Stop the preview server when done.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "Add GitHub Pages deploy workflow and README"
```

Do not push. Hand back to Kevin with the reminder to set Pages Source = GitHub Actions before pushing `astro` → `master`.
