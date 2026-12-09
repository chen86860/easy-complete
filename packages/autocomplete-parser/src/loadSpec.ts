import logger, { Logger } from "loglevel";
import { Settings } from "@easy-complete/api-bindings";
import { convertSubcommand, initializeDefault } from "@fig/autocomplete-shared";
import {
  withTimeout,
  SpecLocationSource,
  splitPath,
  ensureTrailingSlash,
} from "@easy-complete/shared/utils";
import { Subcommand, SpecLocation } from "@easy-complete/shared/internal";
import {
  SETTINGS,
  getSetting,
  executeCommand,
  isInDevMode,
} from "@easy-complete/api-bindings-wrappers";
import {
  importBundledSpec,
  bundledSpecExists,
  SpecFileImport,
  importSpecFromFile,
  isDiffVersionedSpec,
  importFromLocalhost,
  userSpecExists,
  USER_SPECS_DIR,
} from "./loadHelpers.js";
import { DisabledSpecError, MissingSpecError } from "./errors.js";
import { createCache, specCache } from "./caches.js";
import { tryResolveSpecToSubcommand } from "./tryResolveSpecToSubcommand.js";
import { helpFallbackEnabled, loadHelpSpec } from "./helpSpec.js";

/**
 * This searches for the first directory containing a .fig/ folder in the parent directories
 */
const searchFigFolder = async (currentDirectory: string) => {
  try {
    return ensureTrailingSlash(
      (
        await executeCommand({
          command: "bash",
          args: [
            "-c",
            `until [[ -f .fig/autocomplete/build/_shortcuts.js ]] || [[ $PWD = $HOME ]] || [[ $PWD = "/" ]]; do cd ..; done; echo $PWD`,
          ],
          cwd: currentDirectory,
        })
      ).stdout,
    );
  } catch {
    return ensureTrailingSlash(currentDirectory);
  }
};

export const serializeSpecLocation = (location: SpecLocation): string => {
  if (location.type === SpecLocationSource.GLOBAL) {
    return `global://name=${location.name}`;
  }
  return `local://path=${location.path ?? ""}&name=${location.name}`;
};

export const getSpecPath = async (
  name: string,
  cwd: string,
  isScript?: boolean,
): Promise<SpecLocation> => {
  if (name === "?") {
    // If the user is searching for _shortcuts.js by using "?"
    const path = await searchFigFolder(cwd);
    return { name: "_shortcuts", type: SpecLocationSource.LOCAL, path };
  }

  const personalShortcutsToken =
    getSetting(SETTINGS.PERSONAL_SHORTCUTS_TOKEN) || "+";
  if (name === personalShortcutsToken) {
    return { name: "+", type: SpecLocationSource.LOCAL, path: "~/" };
  }

  const [path, basename] = splitPath(name);

  if (!isScript) {
    const type = SpecLocationSource.GLOBAL;

    // If `isScript` is undefined, we are parsing the first token, and
    // any path with a / is a script.
    if (isScript === undefined) {
      // special-case: Symfony has "bin/console" which can be invoked directly
      // and should not require a user to create script completions for it
      if (name === "bin/console" || name.endsWith("/bin/console")) {
        return { name: "php/bin-console", type };
      }
      if (!path.includes("/")) {
        return { name, type };
      }
    } else if (["/", "./", "~/"].every((prefix) => !path.startsWith(prefix))) {
      return { name, type };
    }
  }

  const type = SpecLocationSource.LOCAL;
  if (path.startsWith("/") || path.startsWith("~/")) {
    return { name: basename, type, path };
  }

  const relative = path.startsWith("./") ? path.slice(2) : path;
  return { name: basename, type, path: `${cwd}/${relative}` };
};

type ResolvedSpecLocation =
  | { type: "public"; name: string }
  | { type: "private"; namespace: string; name: string };

const hasPathTraversal = (value: string): boolean =>
  value === "." ||
  value === ".." ||
  value.split(/[\\/]/).some((segment) => segment === "..");

const isSafeSpecBasename = (basename: string): boolean =>
  basename.length > 0 &&
  !hasPathTraversal(basename) &&
  !basename.includes("/") &&
  !basename.includes("\\");

const hasDefaultExport = (
  spec: SpecFileImport | undefined,
): spec is SpecFileImport =>
  Boolean(
    spec &&
      typeof spec === "object" &&
      "default" in spec &&
      spec.default !== undefined &&
      spec.default !== null,
  );

const importUserSpec = async (
  name: string,
  diffVersionedFile: string | undefined,
  localLogger: Logger,
): Promise<SpecFileImport | undefined> => {
  if (diffVersionedFile) {
    if (
      hasPathTraversal(diffVersionedFile) ||
      diffVersionedFile.startsWith("/") ||
      diffVersionedFile.startsWith("\\")
    ) {
      return undefined;
    }
    try {
      const versioned = await importSpecFromFile(
        `${name}/${diffVersionedFile}`,
        USER_SPECS_DIR,
        localLogger,
      );
      if (hasDefaultExport(versioned)) {
        return versioned;
      }
    } catch (_err) {
      // Only fall back to a flat `<name>.js` file during the initial `index`
      // lookup (e.g. a flat user spec overriding a diff-versioned bundled spec).
      if (diffVersionedFile !== "index") {
        return undefined;
      }
    }
  }

  try {
    const spec = await importSpecFromFile(name, USER_SPECS_DIR, localLogger);
    return hasDefaultExport(spec) ? spec : undefined;
  } catch (_err) {
    return undefined;
  }
};

export const importSpecFromLocation = async (
  specLocation: SpecLocation,
  localLogger: Logger = logger,
): Promise<{
  specFile: SpecFileImport;
  resolvedLocation?: ResolvedSpecLocation;
}> => {
  // Try loading spec from `devCompletionsFolder` first.
  const devPath = isInDevMode()
    ? (getSetting(SETTINGS.DEV_COMPLETIONS_FOLDER) as string)
    : undefined;

  const devPort = isInDevMode()
    ? getSetting(SETTINGS.DEV_COMPLETIONS_SERVER_PORT)
    : undefined;

  let specFile: SpecFileImport | undefined;
  let resolvedLocation: ResolvedSpecLocation | undefined;

  if (typeof devPort === "string" || typeof devPort === "number") {
    const { diffVersionedFile, name } = specLocation;
    specFile = await importFromLocalhost(
      diffVersionedFile ? `${name}/${diffVersionedFile}` : name,
      devPort,
    );
  }

  if (!specFile && devPath) {
    try {
      const { diffVersionedFile, name } = specLocation;
      const spec = await importSpecFromFile(
        diffVersionedFile ? `${name}/${diffVersionedFile}` : name,
        devPath,
        localLogger,
      );
      specFile = spec;
    } catch {
      // fallback to loading other specs in dev mode.
    }
  }

  if (!specFile && specLocation.type === SpecLocationSource.LOCAL) {
    // Only allow personal specs from the user's trusted Easy Complete specs
    // directory (~/Library/Application Support/easy-complete/specs/) by
    // default. Never auto-execute untrusted .fig/autocomplete/build/ scripts
    // from arbitrary working directories unless developer mode is active.
    const { name, path, diffVersionedFile } = specLocation;
    const [dirname, basename] = splitPath(`${path || "~/"}${name}`);
    const isHomeSpec = dirname === "~/" && isSafeSpecBasename(basename);

    if (isHomeSpec) {
      if (await userSpecExists(basename)) {
        const userSpec = await importUserSpec(
          basename,
          diffVersionedFile,
          localLogger,
        );
        if (userSpec) {
          specFile = userSpec;
          resolvedLocation = {
            type: "private",
            namespace: "user",
            name: basename,
          };
        }
      }
    } else if (isInDevMode() && isSafeSpecBasename(basename)) {
      specFile = await importSpecFromFile(
        basename,
        `${dirname}.fig/autocomplete/build/`,
        localLogger,
      );
    }
  } else if (!specFile) {
    const { name, diffVersionedFile: versionFileName } = specLocation;
    const isSafeGlobalName =
      !hasPathTraversal(name) &&
      !name.startsWith("/") &&
      !name.startsWith("\\");

    if (isSafeGlobalName && (await userSpecExists(name))) {
      const userSpec = await importUserSpec(name, versionFileName, localLogger);
      if (userSpec) {
        specFile = userSpec;
        resolvedLocation = { type: "private", namespace: "user", name };
      }
    }

    if (!specFile && (await bundledSpecExists(name))) {
      // If we're here, importing was successful.
      try {
        const result = await importBundledSpec(
          versionFileName ? `${name}/${versionFileName}` : name,
        );

        specFile = result;
        resolvedLocation = { type: "public", name };
      } catch (err) {
        localLogger.error("Unable to load bundled spec", err);
        throw err;
      }
    }
  }

  if (!specFile) {
    throw new MissingSpecError("No spec found");
  }

  return { specFile, resolvedLocation };
};

export const loadFigSubcommand = async (
  specLocation: SpecLocation,
  _context?: Fig.ShellContext,
  localLogger: Logger = logger,
): Promise<Fig.Subcommand> => {
  const { name } = specLocation;
  const location = (await isDiffVersionedSpec(name))
    ? { ...specLocation, diffVersionedFile: "index" }
    : specLocation;
  const { specFile } = await importSpecFromLocation(location, localLogger);
  const subcommand = await tryResolveSpecToSubcommand(specFile, specLocation);
  return subcommand;
};

/** Keys of `specCache` entries read from a command's `--help`. */
const fromHelp = createCache<true>();

/**
 * With `helpFallback`, a command that has no spec is completed from its
 * `--help` (see `loadHelpSpec`), unless the `autocomplete.helpFallback`
 * setting is off.
 */
export const loadSubcommandCached = async (
  specLocation: SpecLocation,
  context?: Fig.ShellContext,
  localLogger: Logger = logger,
  helpFallback = false,
): Promise<Subcommand> => {
  const { name, type: source } = specLocation;
  const path =
    specLocation.type === SpecLocationSource.LOCAL ? specLocation.path : "";

  // Do not load completion spec for commands that are 'disabled' by user
  const disabledSpecs =
    <string[]>getSetting(SETTINGS.DISABLE_FOR_COMMANDS) || [];
  if (disabledSpecs.includes(name)) {
    localLogger.info(`Not getting path for disabled spec ${name}`);
    throw new DisabledSpecError("Command requested disabled completion spec");
  }

  const key = [source, path || "", name].join(",");
  if (getSetting(SETTINGS.DEV_MODE_NPM_INVALIDATE_CACHE)) {
    specCache.clear();
    Settings.set(SETTINGS.DEV_MODE_NPM_INVALIDATE_CACHE, false);
  } else if (!getSetting(SETTINGS.DEV_MODE_NPM) && specCache.has(key)) {
    // A spec read from --help stands in for a missing one, only while allowed.
    if (fromHelp.has(key) && !(helpFallback && helpFallbackEnabled())) {
      throw new MissingSpecError("No spec found");
    }
    return specCache.get(key) as Subcommand;
  }

  let readFromHelp = false;

  const subcommand = await withTimeout(
    5000,
    loadFigSubcommand(specLocation, context, localLogger).catch(async (err) => {
      if (
        helpFallback &&
        err instanceof MissingSpecError &&
        source === SpecLocationSource.GLOBAL &&
        helpFallbackEnabled()
      ) {
        const spec = await loadHelpSpec([name]);
        if (spec) {
          localLogger.info(`Completing ${name} from its --help`);
          readFromHelp = true;
          return spec;
        }
      }
      throw err;
    }),
  );
  const converted = convertSubcommand(subcommand, initializeDefault);
  specCache.set(key, converted);
  if (readFromHelp) {
    fromHelp.set(key, true);
  }
  return converted;
};
