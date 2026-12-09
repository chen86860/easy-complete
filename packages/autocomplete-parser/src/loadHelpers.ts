import logger, { Logger } from "loglevel";
import * as semver from "semver";
import {
  ensureTrailingSlash,
  withTimeout,
  exponentialBackoff,
} from "@easy-complete/shared/utils";
import {
  executeCommand,
  flist,
  fread,
  isInDevMode,
} from "@easy-complete/api-bindings-wrappers";
import z from "zod";
import { createCache } from "./caches.js";
import { MOST_USED_SPECS } from "./constants.js";
import { LoadLocalSpecError, BundledSpecError } from "./errors.js";

export const USER_SPECS_DIR =
  "~/Library/Application Support/easy-complete/specs/";
export const LEGACY_HOME_SPECS_DIR = "~/.fig/autocomplete/build/";

export type SpecFileImport =
  | {
      default: Fig.Spec;
      getVersionCommand?: Fig.GetVersionCommand;
    }
  | {
      default: Fig.Subcommand;
      versions: Fig.VersionDiffMap;
    };

const stringImportCache = new Map<string, unknown>();

export const importString = async <T = SpecFileImport>(
  str: string,
): Promise<T> => {
  if (stringImportCache.has(str)) {
    return stringImportCache.get(str) as T;
  }
  const blobUrl = URL.createObjectURL(
    new Blob([str], { type: "text/javascript" }),
  );
  let result: T;
  try {
    result = (await import(
      /* @vite-ignore */
      blobUrl
    )) as T;
  } finally {
    URL.revokeObjectURL(blobUrl);
  }

  stringImportCache.set(str, result);
  return result;
};

/*
 * Deprecated: eventually will just use importLocalSpec above
 * Load a spec import("{path}/{name}")
 */
export async function importSpecFromFile(
  name: string,
  path: string,
  localLogger: Logger = logger,
): Promise<SpecFileImport> {
  const importFromPath = async (fullPath: string) => {
    localLogger.info(`Loading spec from ${fullPath}`);
    const contents = await fread(fullPath);
    if (!contents) {
      throw new LoadLocalSpecError(`Failed to read file: ${fullPath}`);
    }
    return contents;
  };

  let result: string;
  const joinedPath = `${ensureTrailingSlash(path)}${name}`;
  try {
    result = await importFromPath(`${joinedPath}.js`);
  } catch (_) {
    result = await importFromPath(`${joinedPath}/index.js`);
  }

  return importString(result);
}

// TODO: this is a problem for diff-versioned specs
export async function importBundledSpec<T = SpecFileImport>(
  name: string,
): Promise<T> {
  try {
    return await withTimeout(
      20000,
      import(
        /* @vite-ignore */
        `spec://localhost/${name}.js`
      ),
    );
  } catch {
    throw new BundledSpecError("Unable to load bundled spec");
  }
}

async function fetchBundledJson(path: string): Promise<unknown> {
  return exponentialBackoff(
    {
      attemptTimeout: 1000,
      baseDelay: 500,
      maxRetries: 5,
      jitter: 100,
    },
    () => fetch(`spec://localhost/${path}.json`).then((res) => res.json()),
  );
}

// TODO: this is a problem for diff-versioned specs
export async function importFromLocalhost<T = SpecFileImport>(
  name: string,
  port: number | string,
): Promise<T> {
  return withTimeout(
    20000,
    import(
      /* @vite-ignore */
      `http://localhost:${port}/${name}.js`
    ),
  );
}

const cachedCLIVersions: Record<string, string | undefined> = {};

export const getCachedCLIVersion = (key: string) =>
  cachedCLIVersions[key] ?? null;

export async function getVersionFromFullFile(
  specData: SpecFileImport,
  name: string,
) {
  // if the default export is a function it is a versioned spec
  if (typeof specData.default === "function") {
    try {
      const storageKey = `cliVersion-${name}`;
      const version = getCachedCLIVersion(storageKey);
      if (!isInDevMode() && version !== null) {
        return version;
      }

      if ("getVersionCommand" in specData && specData.getVersionCommand) {
        const newVersion = await specData.getVersionCommand(executeCommand);
        cachedCLIVersions[storageKey] = newVersion;
        return newVersion;
      }

      const newVersion = semver.clean(
        (
          await executeCommand({
            command: name,
            args: ["--version"],
          })
        ).stdout,
      );
      if (newVersion) {
        cachedCLIVersions[storageKey] = newVersion;
        return newVersion;
      }
    } catch {
      /**/
    }
  }
  return undefined;
}

let bundledSpecIndexRequest:
  | Promise<{
      completions: Set<string>;
      diffVersionedSpecs: Set<string>;
    }>
  | undefined;

const USER_SPECS_CACHE_TTL_MS = 5_000;
const userSpecsDirCache = createCache<{
  entries: Set<string>;
  expiresAt: number;
}>();
let userSpecsDirRequest: Promise<Set<string>> | undefined;

export function clearSpecIndex() {
  bundledSpecIndexRequest = undefined;
  userSpecsDirCache.clear();
  userSpecsDirRequest = undefined;
}

const loadUserSpecEntries = async (): Promise<Set<string>> => {
  const cached = userSpecsDirCache.get("entries");
  if (cached && cached.expiresAt > Date.now()) {
    return cached.entries;
  }

  if (userSpecsDirRequest === undefined) {
    userSpecsDirRequest = withTimeout(1000, flist(USER_SPECS_DIR))
      .then((fileNames) => {
        const entries = new Set(fileNames);
        userSpecsDirCache.set("entries", {
          entries,
          expiresAt: Date.now() + USER_SPECS_CACHE_TTL_MS,
        });
        return entries;
      })
      .catch(() => {
        const empty = new Set<string>();
        userSpecsDirCache.set("entries", {
          entries: empty,
          expiresAt: Date.now() + USER_SPECS_CACHE_TTL_MS,
        });
        return empty;
      })
      .finally(() => {
        userSpecsDirRequest = undefined;
      });
  }

  return userSpecsDirRequest;
};

export async function userSpecExists(name: string): Promise<boolean> {
  if (!name) {
    return false;
  }
  const entries = await loadUserSpecEntries();
  if (entries.size === 0) {
    return false;
  }
  const topSegment = name.split("/")[0];
  return entries.has(`${topSegment}.js`) || entries.has(topSegment);
}

const INDEX_ZOD = z.object({
  completions: z.array(z.string()),
  diffVersionedCompletions: z.array(z.string()),
});

const loadBundledSpecIndex = async () => {
  if (bundledSpecIndexRequest === undefined) {
    bundledSpecIndexRequest = fetchBundledJson("index")
      .then(INDEX_ZOD.parse)
      .then((index) => ({
        completions: new Set(index.completions),
        diffVersionedSpecs: new Set(index.diffVersionedCompletions),
      }))
      .catch(() => {
        bundledSpecIndexRequest = undefined;
        return { completions: new Set(), diffVersionedSpecs: new Set() };
      });
  }
  return bundledSpecIndexRequest;
};

export async function bundledSpecExists(name: string): Promise<boolean> {
  const { completions } = await loadBundledSpecIndex();
  return completions.has(name);
}

export async function isDiffVersionedSpec(name: string): Promise<boolean> {
  const { diffVersionedSpecs } = await loadBundledSpecIndex();
  return diffVersionedSpecs.has(name);
}

export async function preloadSpecs(): Promise<SpecFileImport[]> {
  return Promise.all(
    MOST_USED_SPECS.map(async (name) => {
      // TODO: refactor everything to allow the correct diff-versioned specs to be loaded
      // too, now we are only loading the index
      if (await isDiffVersionedSpec(name)) {
        return importBundledSpec(`${name}/index`);
      }
      return importBundledSpec(name);
    }).map((promise) => promise.catch((e) => e)),
  );
}
