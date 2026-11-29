import { makeArray } from "@easy-complete/shared/utils";
import { Suggestion } from "@easy-complete/shared/internal";
import { SETTINGS, getSetting } from "@easy-complete/api-bindings-wrappers";

// { command: { commandParam: count/lastUsedDate } }
// e.g. git: { add: 2, push: 4 }
type Index = Record<string, Record<string, number>>;

const createNullMap = <T>(): Record<string, T> =>
  Object.create(null) as Record<string, T>;

const readIndex = (storageKey: string): Index => {
  const index = createNullMap<Record<string, number>>();
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return index;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [cmd, entries] of Object.entries(parsed)) {
        if (entries && typeof entries === "object" && !Array.isArray(entries)) {
          const cmdMap = createNullMap<number>();
          for (const [param, count] of Object.entries(entries)) {
            if (typeof count === "number" && Number.isFinite(count)) {
              cmdMap[param] = count;
            }
          }
          index[cmd] = cmdMap;
        }
      }
    }
  } catch {
    // Ignore corrupted or unavailable localStorage; start from an empty index.
  }
  return index;
};

const frequencyIndex: Index = readIndex("term_frequency_index_fig_only");
const recencyIndex: Index = readIndex("term_frequency_index_fig_only_recency");

// This function is called every time a user does an autocomplete command
export const updateAutocompleteIndexFromUserInsert = (
  cmd: string,
  param: string,
) => {
  if (param.includes("↪")) return;

  const frequencyIndexCmd = frequencyIndex[cmd] ?? createNullMap<number>();
  const recencyIndexCmd = recencyIndex[cmd] ?? createNullMap<number>();

  frequencyIndex[cmd] = Object.assign(
    createNullMap<number>(),
    frequencyIndexCmd,
    {
      [param]: (frequencyIndexCmd[param] || 0) + 1,
    },
  );

  recencyIndex[cmd] = Object.assign(createNullMap<number>(), recencyIndexCmd, {
    [param]: Date.now(),
  });

  try {
    // Update frequency index
    localStorage.setItem(
      "term_frequency_index_fig_only",
      JSON.stringify(frequencyIndex),
    );

    // Update recency index
    localStorage.setItem(
      "term_frequency_index_fig_only_recency",
      JSON.stringify(recencyIndex),
    );
  } catch {
    // Ignore storage quota / privacy-mode errors.
  }
};

export const updatePriorities = (suggestions: Suggestion[], cmd: string) => {
  let idxToUse;

  // Default setting for autocomplete.sortMethod is "recency".
  try {
    if (getSetting(SETTINGS.SORT_METHOD) !== "alphabetical") {
      idxToUse = recencyIndex;
    }
  } catch (_err) {
    idxToUse = recencyIndex;
  }

  const cmdRecency = idxToUse && idxToUse[cmd];

  return suggestions.map((suggestion) => {
    const name = makeArray(suggestion.name)[0] || "";
    const recency = name !== "../" && cmdRecency && cmdRecency[name];
    const recencyBoost = recency ? recency / 10000000000000 : 0;

    let priority = suggestion.priority || 50;
    if (suggestion.type !== "auto-execute") {
      priority = Math.max(Math.min(100, priority), 0);
    }

    if (recency && priority >= 50 && priority <= 75) {
      priority = 75 + recencyBoost;
    } else {
      priority += recencyBoost;
    }
    return { ...suggestion, priority };
  });
};
