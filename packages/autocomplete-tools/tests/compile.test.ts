import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const binPath = join(packageDir, "bin", "autocomplete-tools.js");

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("autocomplete-tools compile", () => {
  it("bundles standard, nested, and versioned specs and emits sorted index files", () => {
    const workDir = mkdtempSync(join(tmpdir(), "ec-tools-compile-"));
    tempDirs.push(workDir);

    mkdirSync(join(workDir, "src", "bar"), { recursive: true });
    mkdirSync(join(workDir, "src", "ver"), { recursive: true });

    writeFileSync(
      join(workDir, "src", "foo.ts"),
      `const spec = { name: "foo", description: "Foo CLI" }; export default spec;\n`,
      "utf8",
    );
    writeFileSync(
      join(workDir, "src", "bar", "baz.ts"),
      `const spec = { name: "baz", description: "Nested CLI" }; export default spec;\n`,
      "utf8",
    );
    writeFileSync(
      join(workDir, "src", "ver", "1.0.0.ts"),
      `const spec = { name: "ver", description: "v1" }; export default spec;\n`,
      "utf8",
    );
    writeFileSync(
      join(workDir, "src", "ver", "index.ts"),
      `export default async () => ({ name: "ver" });\n`,
      "utf8",
    );

    execFileSync(process.execPath, [binPath, "compile", "--outdir", "out"], {
      cwd: workDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });

    const outDir = join(workDir, "out");
    expect(existsSync(join(outDir, "foo.js"))).toBe(true);
    expect(existsSync(join(outDir, "bar", "baz.js"))).toBe(true);
    expect(existsSync(join(outDir, "ver", "index.js"))).toBe(true);
    expect(existsSync(join(outDir, "index.js"))).toBe(true);
    expect(existsSync(join(outDir, "dynamic", "index.js"))).toBe(true);

    const indexJson = JSON.parse(readFileSync(join(outDir, "index.json"), "utf8"));
    expect(indexJson).toEqual({
      completions: ["bar/baz", "foo", "ver", "ver/1.0.0"],
      diffVersionedCompletions: ["ver"],
    });
  });
});
