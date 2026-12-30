/**
 * Vite plugin: writes licenses.txt, with the license of every package whose files are in the build.
 * The About page reads it (client/src/components/AboutPage.tsx), so the two share this layout:
 * parts split by SEPARATOR, each with a line of names, an empty line, the license's name, an empty line, its text.
 */
import fs from "fs";
import path from "path";
import type { Plugin } from "vite";
import { SEPARATOR } from "../shared/licenses";

const TEXTS = path.join(import.meta.dirname, "licenses");
/** Packages published without their license's text: it is copied from their repository into script/licenses/. */
const NO_TEXT: [RegExp, string][] = [
  [/^@radix-ui\//, "radix-ui.txt"],
  [/^react-remove-scroll-bar$/, "react-remove-scroll-bar.txt"],
  [/^wouter$/, "wouter.txt"],
];
/** In the build, but not as modules of their own: styles, and code that the build tools add. */
const ALSO = ["tailwindcss", "tailwindcss-animate"];

export function licenses(): Plugin {
  return {
    name: "licenses",
    apply: "build",
    generateBundle() {
      const root = path.join(import.meta.dirname, "..", "node_modules");
      const folders = new Set(ALSO.map((name) => path.join(root, name)));
      for (const id of Array.from(this.getModuleIds())) {
        // The last node_modules in the path: a package may carry its own copy of another
        const m = id.replace(/\\/g, "/").replace(/^\0/, "").match(/^(.*\/node_modules\/(?:@[^/]+\/)?[^/?]+)\//);
        if (m) folders.add(m[1]);
      }

      /** Packages with the very same license share one part. */
      const parts = new Map<string, Set<string>>();
      const add = (name: string, license: string, text: string) => {
        const key = `${license}\n\n${text.replace(/\r\n/g, "\n").trim()}`;
        parts.set(key, (parts.get(key) ?? new Set<string>()).add(name));
      };
      for (const folder of Array.from(folders)) {
        const pkg = JSON.parse(fs.readFileSync(path.join(folder, "package.json"), "utf8"));
        const own = fs.readdirSync(folder).find((f) => /^(licen[cs]e|copying)/i.test(f));
        const copied = NO_TEXT.find(([name]) => name.test(pkg.name))?.[1];
        if (!own && !copied) this.error(`${pkg.name} has no license text: add it to script/licenses/ and script/licenses.ts`);
        add(`${pkg.name} ${pkg.version}`, pkg.license, fs.readFileSync(own ? path.join(folder, own) : path.join(TEXTS, copied!), "utf8"));
      }
      add("shadcn/ui", "MIT", fs.readFileSync(path.join(TEXTS, "shadcn-ui.txt"), "utf8")); // components/ui began as copies of it
      add("vite", "MIT", fs.readFileSync(path.join(TEXTS, "vite.txt"), "utf8")); // its own file also lists tools that aren't in the build

      const source = Array.from(parts, ([license, names]) => `${Array.from(names).sort().join(", ")}\n\n${license}`)
        .sort()
        .join(SEPARATOR);
      this.emitFile({ type: "asset", fileName: "licenses.txt", source });
    },
  };
}
