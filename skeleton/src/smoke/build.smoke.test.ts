import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../..");
const CANARY = "HK_SECRET_CANARY_9f3a1c";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe("build smoke tests", () => {
  for (const app of ["ghostgrid", "tremor-wraiths"]) {
    it(`${app} builds to static files without secrets`, () => {
      const appDir = join(root, "apps", app);
      const vite = join(appDir, "node_modules", "vite", "bin", "vite.js");
      if (!existsSync(vite)) throw new Error(`Run npm install in apps/${app} first`);
      const out = mkdtempSync(join(tmpdir(), `hk-${app}-`));
      try {
        // Env var without the VITE_ prefix must never reach the bundle.
        execFileSync(process.execPath, [vite, "build", "--outDir", out, "--emptyOutDir"], {
          cwd: appDir,
          env: { ...process.env, HK_SECRET: CANARY },
          stdio: "pipe",
        });
        const all = files(out);
        expect(all.some((f) => f.endsWith("index.html"))).toBe(true);
        expect(all.some((f) => f.endsWith(".js"))).toBe(true);
        expect(all.some((f) => f.endsWith(".env") || f.includes(".env."))).toBe(false);
        for (const f of all.filter((f) => /\.(js|css|html)$/.test(f))) {
          const text = readFileSync(f, "utf8");
          expect(text).not.toContain(CANARY);
          expect(text).not.toMatch(/api[_-]?key=|Authorization:\s*Bearer/i);
        }
      } finally {
        rmSync(out, { recursive: true, force: true });
      }
    }, 120_000);
  }

  it("the skeleton test command is a single run", () => {
    const pkg = JSON.parse(readFileSync(join(root, "skeleton", "package.json"), "utf8"));
    expect(pkg.scripts.test).toBe("vitest --run");
  });
});
