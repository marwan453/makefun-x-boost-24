// X-boost entry: validates POSTS.json and copies it to the output directory.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "POSTS.json");

const raw = readFileSync(source, "utf8");
const data = JSON.parse(raw) as { posts?: unknown };
if (!Array.isArray(data.posts) || data.posts.length < 1 || data.posts.length > 4) {
  throw new Error("POSTS.json must list between 1 and 4 posts");
}
const pattern = /^https:\/\/(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;
const seen = new Set<string>();
for (const post of data.posts) {
  if (typeof post !== "string" || !pattern.test(post)) {
    throw new Error(`Invalid X status URL: ${String(post)}`);
  }
  if (seen.has(post)) throw new Error(`Duplicate post URL: ${post}`);
  seen.add(post);
}

function pickOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv) return fromEnv;
  try {
    mkdirSync("/output", { recursive: true });
    return "/output";
  } catch {
    return join(here, "out");
  }
}

const outDir = pickOutputDir();
mkdirSync(outDir, { recursive: true });
const dest = join(outDir, "POSTS.json");
copyFileSync(source, dest);
if (!existsSync(dest)) throw new Error("Copy failed");
const copied = readFileSync(dest);
if (!copied.equals(Buffer.from(raw, "utf8"))) {
  throw new Error("Copied POSTS.json differs from the source");
}
console.log(`Wrote ${data.posts.length} posts to ${dest}`);
