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
];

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
