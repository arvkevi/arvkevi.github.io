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
