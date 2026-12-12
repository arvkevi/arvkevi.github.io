# arvkevi's thoughts

Source for [arvkevi's thoughts](https://arvkevi.github.io), built with [Astro](https://astro.build) and the
[AstroPaper](https://github.com/satnaing/astro-paper) theme (v7.2.1).

## Local development

```sh
npm i -g pnpm      # once
pnpm install       # once, and after pulling dependency changes
pnpm dev           # http://localhost:4321, live reload
pnpm build         # full build into dist/, ends with scripts/check-dist.mjs
pnpm preview       # serve the built dist/ locally
```

`scripts/check-dist.mjs` fails the build if a promised page is missing: each post, its images, the old Pelican
URLs that redirect to the new post pages, and the Elsewhere page. Add an entry there when you add something that
must not break.

## Writing a post

Create `src/content/posts/<slug>.md` (served at `/posts/<slug>/`) with this front matter:

```yaml
---
title: "Post title"
pubDatetime: 2026-12-11
description: "One line for the post list, search and social cards."
tags: ["python"]
---
```

Put images in `public/images/` and reference them as `![alt](/images/name.png)`.
Use `.mdx` instead of `.md` when a post needs components.

## Adding an article published elsewhere

Edit `src/content/pages/elsewhere.md` (the Elsewhere page in the top menu).

## Deploy

Pushing to `master` runs `.github/workflows/deploy.yml`, which builds the site and publishes it to GitHub Pages.
One-time setup: in the repo's Settings → Pages, set **Source** to **GitHub Actions**.
