import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { parse } from "../src/parser";
import { getCommand } from "../src/command";

function parseCommand(command: string): string {
  return JSON.stringify(parse(command), null, "  ");
}

/**
 *
 * @param filePath The path to the file to parse
 * @param nameComment The first character of each title line
 */
function getData(
  filePath: string,
  nameComment: string,
): [name: string, value: string][] {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, "");
    return [];
  }
  return fs
    .readFileSync(filePath, { encoding: "utf8" })
    .split("\n\n")
    .map((testCase) => {
      const firstNewline = testCase.indexOf("\n");
      const title = testCase.slice(0, firstNewline);
      const block = testCase.slice(firstNewline);
      return [title.slice(nameComment.length).trim(), block.trim()];
    });
}

function outputNewFile(
  filePath: string,
  nameComment: string,
  data: [name: string, value: string][],
) {
  fs.writeFileSync(
    filePath,
    data.reduce(
      (previous, current, index) =>
        `${previous}${index > 0 ? "\n\n" : ""}${nameComment} ${current[0]}\n${
          current[1]
        }`,
      "",
    ),
  );
}

function notIncludedIn<K>(setA: Set<K>, setB: Set<K>): K[] {
  const notIncluded: K[] = [];
  for (const v of setA) {
    if (!setB.has(v)) notIncluded.push(v);
  }
  return notIncluded;
}

function mapKeysDiff<K, V>(mapA: Map<K, V>, mapB: Map<K, V>) {
  const keysA = new Set(mapA.keys());
  const keysB = new Set(mapB.keys());
  return [
    notIncludedIn(keysA, keysB), // keys of A not included in B
    notIncludedIn(keysB, keysA), // keys of B not included in A
  ];
}

describe("parser fixtures", () => {
  const fixturesPath = path.join(import.meta.dirname, "fixtures");
  const fixtures = fs.readdirSync(fixturesPath);
  describe.each(fixtures)("%s", (fixture) => {
    const inputFile = path.join(fixturesPath, fixture, "input.sh");
    const outputFile = path.join(fixturesPath, fixture, "output.txt");
    const inputData = new Map(getData(inputFile, "###"));
    const outputData = new Map(getData(outputFile, "//"));

    // clean diffs and regenerate files if required.
    if (!process.env.NO_FIXTURES_EDIT) {
      const [newInputs, extraOutputs] = mapKeysDiff(inputData, outputData);
      extraOutputs.forEach((v) => outputData.delete(v));
      newInputs.forEach((v) =>
        outputData.set(v, parseCommand(inputData.get(v) ?? "")),
      );
      if (extraOutputs.length || newInputs.length) {
        outputNewFile(outputFile, "//", [...outputData.entries()]);
      }
    }

    it.each([...inputData.keys()])("%s", (caseName) => {
      const input = inputData.get(caseName);
      const output = outputData.get(caseName);
      expect(parseCommand(input ?? "")).toEqual(output);
    });
  });
});

describe("parser edge cases", () => {
  it("parses empty environment variable assignments without throwing", () => {
    expect(() => parse("FOO=")).not.toThrow();
    const cmd = getCommand("FOO= git status", {});
    expect(cmd?.tokens.map((t) => t.text)).toEqual(["git", "status"]);
  });

  it("computes absolute subscript indices after earlier assignments", () => {
    const ast = parse("A=1 B[0]=2");
    const assignmentList = ast.children[0];
    expect(assignmentList.children).toHaveLength(2);
    const second = assignmentList.children[1];
    expect(second.name.startIndex).toBe(4);
    expect(second.name.endIndex).toBe(8);
    expect(second.name.text).toBe("B[0]");
    if ("name" in second.name) {
      expect(second.name.name.startIndex).toBe(4);
      expect(second.name.name.endIndex).toBe(5);
      expect(second.name.name.text).toBe("B");
      expect(second.name.children[0].startIndex).toBe(6);
      expect(second.name.children[0].endIndex).toBe(7);
      expect(second.name.children[0].text).toBe("0");
    }
  });

  it("does not crash when command name matches Object.prototype keys", () => {
    const cmd = getCommand("toString foo", {});
    expect(cmd?.tokens.map((t) => t.text)).toEqual(["toString", "foo"]);

    const ctorCmd = getCommand("constructor bar", {});
    expect(ctorCmd?.tokens.map((t) => t.text)).toEqual(["constructor", "bar"]);
  });
});
