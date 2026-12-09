// Next 16.5 static export writes segment prefetch files as folders (`work/__next.work/__PAGE__.txt`), while
// the client requests flat names (`work/__next.work.__PAGE__.txt`), so every prefetch 404s on a static host.
// This writes the flat alias next to each one. Safe to delete once Next emits matching names.
import { copyFile, readdir } from "node:fs/promises";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "..", "out");
let n = 0;

async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (!e.isDirectory() || p.includes(`${path.sep}_next${path.sep}`) || e.name === "_next") continue;
    if (e.name.startsWith("__next.")) await alias(dir, p, e.name);
    else await walk(p);
  }
}

async function alias(parent, segDir, prefix) {
  for (const e of await readdir(segDir, { withFileTypes: true, recursive: true })) {
    if (!e.isFile()) continue;
    const rel = path.relative(segDir, path.join(e.parentPath, e.name)).split(path.sep).join(".");
    await copyFile(path.join(e.parentPath, e.name), path.join(parent, `${prefix}.${rel}`));
    n++;
  }
}

await walk(out);
console.log(`segment aliases: ${n}`);
