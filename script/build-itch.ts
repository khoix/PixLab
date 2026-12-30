/**
 * Builds the game for itch.io, checks it, and makes the ZIP to upload:
 *
 *   npm run build:itch
 *
 * The files are in dist-itch/, the ZIP in build/itch/. It publishes nothing.
 */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { build } from "vite";

const out = path.resolve("dist-itch");
Object.assign(process.env, { VITE_BASE_URL: "./", VITE_ITCH: "true", NODE_ENV: "production" });
await build({ build: { outDir: out, emptyOutDir: true } });

const files = (fs.readdirSync(out, { recursive: true, withFileTypes: true }) as fs.Dirent[])
  .filter((f) => f.isFile())
  .map((f) => path.join(f.parentPath, f.name))
  .map((file) => ({ file, name: path.relative(out, file).replace(/\\/g, "/"), size: fs.statSync(file).size }));
const total = files.reduce((sum, f) => sum + f.size, 0);
const MB = 1024 * 1024;

const problems: string[] = [];
// https://itch.io/docs/creators/html5
if (files.length > 1000) problems.push(`${files.length} files; itch.io allows 1,000`);
if (total > 500 * MB) problems.push(`${Math.round(total / MB)} MB; itch.io allows 500`);
for (const f of files) {
  if (f.size > 200 * MB) problems.push(`${f.name} is over 200 MB`);
  if (f.name.length > 240) problems.push(`${f.name} has too long a name`);
  if (!/^[A-Za-z0-9._/-]+$/.test(f.name)) problems.push(`${f.name} needs a plainer name`);
  if (f.name.endsWith(".map")) problems.push(`${f.name} is a source map`);
  if (/\.(js|css|html)$/.test(f.name)) {
    const text = fs.readFileSync(f.file, "utf8");
    // Developer tools, and fonts from Google, stay out of this build
    for (const word of ["__PIXLAB_", "CODE DECODER", "DIAGNOSTICS OVERLAY", "fonts.googleapis.com", "fonts.gstatic.com"]) {
      if (text.includes(word)) problems.push(`${f.name} contains "${word}"`);
    }
  }
}
if (/(?:src|href)="\/(?!\/)/.test(fs.readFileSync(path.join(out, "index.html"), "utf8"))) {
  problems.push("index.html has an address that starts with /, which itch.io cannot serve");
}
if (!files.some((f) => f.name === "licenses.txt")) problems.push("licenses.txt is missing");
if (problems.length > 0) throw new Error(`Not packed:\n- ${problems.join("\n- ")}`);

const label = (process.env.GITHUB_SHA ?? execFileSync("git", ["rev-parse", "HEAD"]).toString()).trim().slice(0, 7);
const zip = path.resolve("build/itch", `pixel-labyrinth-itch-${label}.zip`);
fs.mkdirSync(path.dirname(zip), { recursive: true });
fs.rmSync(zip, { force: true });
execFileSync("zip", ["-q", "-r", "-X", zip, "."], { cwd: out });
console.log(`${zip}\n${files.length} files, ${(total / MB).toFixed(1)} MB unpacked, ${(fs.statSync(zip).size / MB).toFixed(1)} MB zipped`);
