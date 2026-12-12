# arvkevi.github.io

Source for [Kevin Arvai's Blog](https://arvkevi.github.io), built with [Hugo](https://gohugo.io) and the [PaperMod](https://github.com/adityatelange/hugo-PaperMod) theme.

## Local development

```sh
brew install hugo                   # once
git submodule update --init         # once, after cloning
hugo server -D                      # http://localhost:1313, live reload, includes drafts
```

## Writing a post

```sh
hugo new posts/my-post.md
```

Put images in `static/images/` and reference them as `![alt](/images/name.png)`.

## Deploy

Pushing to `master` runs `.github/workflows/hugo.yaml`, which builds the site and publishes it to GitHub Pages.
One-time setup: in the repo's Settings → Pages, set **Source** to **GitHub Actions**.
