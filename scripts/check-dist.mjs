// Asserts the built site in dist/ has every page the blog promises. Runs at the end of `pnpm build`.
// Entry: [path in dist, RegExp | null, { absent: true }?]
//   null              -> the file must exist
//   RegExp            -> the file's text must match
//   { absent: true }  -> the file's text must NOT match
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const checks = [
  ["index.html", /<title>arvkevi(&#39;|')s thoughts<\/title>/],
  ["index.html", /Data, genomics, and Python, with figures\./],
  ["rss.xml", /arvkevi(&#39;|&apos;|')s thoughts/],
  ["pagefind/pagefind.js", null],
  // ported posts, their images, and tags
  ["posts/out-of-core-genomics/index.html", /Out of Core Genomics/],
  ["posts/parsing-gnomad-genotype-arrays/index.html", /Exploring genotype arrays in gnomAD \.vcf files/],
  ["posts/twilio-alerts-on-code-execution/index.html", /Twilio message alerts on code execution/],
  ["images/23andMe_raw.JPG", null],
  ["images/dask-parquet-query.jpg", null],
  ["images/out-of-core-genomics-fig1.png", null],
  ["images/twilio_signup.JPG", null],
  ["images/twilio_auth.JPG", null],
  ["tags/bioinformatics/index.html", null],
  ["tags/lifehack/index.html", null],
  // Elsewhere page, nav link, About
  ["elsewhere/index.html", /realpython\.com\/k-means-clustering-python\//],
  ["elsewhere/index.html", /tune-in-decision-threshold-optimization-with-scikit-learns-tunedthresholdclassifiercv-7de558a2cf58/],
  ["elsewhere/index.html", /five-tips-for-contributing-to-open-source-software-8fd3d6f5606f/],
  ["elsewhere/index.html", /fine-tuning-a-classifier-in-scikit-learn-66e048c21e65/],
  ["elsewhere/index.html", /out-of-core-genomics-8aa5ef487d1e/],
  ["elsewhere/index.html", /source=rss/, { absent: true }],
  ["index.html", /href="\/elsewhere\/?"/],
  ["about/index.html", /Data, genomics, and Python, with figures\./],
  ["about/index.html", /AstroPaper/, { absent: true }],
  // home intro is ours, not the theme demo's
  ["index.html", /Mingalaba|AstroPaper is a minimal/, { absent: true }],
  // "Posts elsewhere": menu label, page title, profile links; Posts page subtitle
  ["index.html", />\s*Posts elsewhere\s*</],
  ["elsewhere/index.html", /<h1[^>]*>Posts elsewhere<\/h1>/],
  ["elsewhere/index.html", /href="https:\/\/www\.kaggle\.com\/kevinarvai"/],
  ["elsewhere/index.html", /href="https:\/\/huggingface\.co\/arvkevi"/],
  ["elsewhere/index.html", /href="https:\/\/scholar\.google\.com\/citations\?user=lroXk_4AAAAJ"/],
  ["posts/index.html", /Stuff I(&#39;|')ve thought about and been bold enough to share/],
  // social previews use the site's own generated card, not the theme's promo image
  ["index.html", /property="og:image" content="https:\/\/arvkevi\.github\.io\/og\.png"/],
  ["elsewhere/index.html", /default-og/, { absent: true }],
  ["og.png", null],
  // no Archives icon or page in the menu
  ["index.html", /href="\/archives\/?"/, { absent: true }],
  // the NBA story: its page with its charts, and listed, in the feed and in the sitemap
  ["posts/game-shapes/index.html", /How Did the Game Go\?/],
  ["posts/game-shapes/index.html", /ShapeMixBySeason/],
  ["posts/index.html", /posts\/game-shapes/],
  ["rss.xml", /posts\/game-shapes/],
  ["sitemap-0.xml", /posts\/game-shapes/],
  // its share-image page: built with both charts and a true headline, but unlisted
  ["share/game-shapes/index.html", /most lopsided season in 30 years/],
  ["share/game-shapes/index.html", /name="robots" content="noindex"/],
  ["sitemap-0.xml", /\/share\//, { absent: true }],
  // the launch-day address redirects
  ["posts/six-ways-an-nba-game-unfolds/index.html", /posts\/game-shapes/],
  // old Pelican Atom feed URL keeps serving the feed
  ["feeds/all.atom.xml", /arvkevi(&#39;|&apos;|')s thoughts/],
];

// Old Pelican URLs: each redirect page must point at its post, and that post must exist.
const redirects = {
  "Out_of_Core_Genomics.html": "/posts/out-of-core-genomics/",
  "parse-gnomAD-genotypes.html": "/posts/parsing-gnomad-genotype-arrays/",
  "Twilio alerts.html": "/posts/twilio-alerts-on-code-execution/",
};
for (const [from, to] of Object.entries(redirects)) {
  checks.push([from, new RegExp(`url=${to}"`)]);
  checks.push([`${to.slice(1)}index.html`, null]);
}

const failures = [];
for (const [path, pattern, opts] of checks) {
  const file = join("dist", path);
  if (!existsSync(file)) {
    failures.push(`missing: ${path}`);
    continue;
  }
  if (!pattern) continue;
  const found = pattern.test(readFileSync(file, "utf8"));
  if (opts?.absent && found) failures.push(`${path} should not match ${pattern}`);
  if (!opts?.absent && !found) failures.push(`${path} does not match ${pattern}`);
}

if (failures.length) {
  console.error(`check-dist: ${failures.length} of ${checks.length} checks failed`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`check-dist: ${checks.length} checks passed`);
