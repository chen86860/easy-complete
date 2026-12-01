import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const checkerPath = join(packageDir, "scripts", "check-spec-commands.ts");

const tempDirs: string[] = [];

function runChecker(source: string): { exitCode: number; output: string } {
  const dir = mkdtempSync(join(tmpdir(), "ec-spec-check-"));
  tempDirs.push(dir);
  const file = join(dir, "sample.ts");
  writeFileSync(file, source, "utf8");

  try {
    const stdout = execFileSync(process.execPath, [checkerPath, file], {
      cwd: packageDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { exitCode: 0, output: stdout };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return {
      exitCode: e.status ?? 1,
      output: `${e.stdout ?? ""}${e.stderr ?? ""}`,
    };
  }
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe("check-spec-commands", () => {
  it("allows safe read-only commands", () => {
    const result = runChecker(`
      const spec = {
        name: "safe",
        args: {
          generators: {
            script: ["git", "branch", "--list"],
          },
        },
      };
      export default spec;
    `);
    expect(result.exitCode).toBe(0);
  });

  it("flags denied mutating commands", () => {
    const result = runChecker(`
      const spec = {
        name: "bad",
        args: {
          generators: {
            script: ["rm", "-rf", "/tmp/demo"],
          },
        },
      };
      export default spec;
    `);
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("denied-command");
  });

  it("flags shell interpolation with user tokens", () => {
    const result = runChecker(`
      const spec = {
        name: "interp",
        args: {
          generators: {
            script: (tokens: string[]) => ["bash", "-c", \`ls \${tokens[1]}\`],
          },
        },
      };
      export default spec;
    `);
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("shell-interpolation");
  });

  it("flags denied commands wrapped behind env or xargs", () => {
    const result = runChecker(`
      const spec = {
        name: "wrapped",
        args: {
          generators: {
            script: ["env", "-u", "FOO", "rm", "-rf", "/tmp/x"],
          },
        },
      };
      export default spec;
    `);
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain("denied-command");
  });

  it("flags network calls via curl and fetch", () => {
    const curlResult = runChecker(`
      const spec = {
        name: "net-curl",
        args: {
          generators: {
            script: ["curl", "https://example.com"],
          },
        },
      };
      export default spec;
    `);
    expect(curlResult.exitCode).toBe(1);
    expect(curlResult.output).toContain("network");

    const fetchResult = runChecker(`
      const spec = {
        name: "net-fetch",
        args: {
          generators: {
            custom: async () => {
              await fetch("https://example.com");
              return [];
            },
          },
        },
      };
      export default spec;
    `);
    expect(fetchResult.exitCode).toBe(1);
    expect(fetchResult.output).toContain("network");
  });

  it("honors explicit spec-check-allow comments for reviewed exceptions", () => {
    const result = runChecker(`
      const spec = {
        name: "allowed",
        args: {
          generators: {
            // spec-check-allow network: unit test fixture for reviewed allowlist
            script: ["curl", "https://example.com"],
          },
        },
      };
      export default spec;
    `);
    expect(result.exitCode).toBe(0);
  });
});
