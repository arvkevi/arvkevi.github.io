import { defineAstroPaperConfig } from "./src/types/config";

export default defineAstroPaperConfig({
  site: {
    url: "https://arvkevi.github.io/",
    title: "arvkevi's thoughts",
    description: "Data, genomics, and Python, with figures.",
    author: "Kevin Arvai",
    profile: "https://github.com/arvkevi",
    ogImage: "default-og.jpg",
    lang: "en",
    dir: "ltr",
  },
  posts: {
    perPage: 4,
    perIndex: 4,
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: true,
    showArchives: true,
    showBackButton: true,
    editPost: {
      enabled: true,
      url: "https://github.com/arvkevi/arvkevi.github.io/edit/master/",
    },
    search: "pagefind",
    toc: true,
  },
  socials: [
    { name: "github",   url: "https://github.com/arvkevi" },
    { name: "linkedin", url: "https://www.linkedin.com/in/kevinarvai" },
  ],
  shareLinks: [
    { name: "x",        url: "https://x.com/intent/post?url=" },
    { name: "linkedin", url: "https://www.linkedin.com/sharing/share-offsite/?url=" },
    { name: "mail",     url: "mailto:?subject=See%20this%20post&body=" },
  ],
});
