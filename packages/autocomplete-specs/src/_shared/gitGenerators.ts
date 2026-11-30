const filterMessages = (out: string): string => {
  return out.startsWith("warning:") || out.startsWith("error:")
    ? out.split("\n").slice(1).join("\n")
    : out;
};

const postProcessTrackedFiles: Fig.Generator["postProcess"] = (
  out,
  context,
) => {
  const output = filterMessages(out);

  if (output.startsWith("fatal:")) {
    return [];
  }

  const files = output.split("\n").map((file) => {
    const arr = file.trim().split(" ");

    return { working: arr[0], file: arr.slice(1).join(" ").trim() };
  });

  return [
    ...files.map((item) => {
      const file = item.file.replace(/^"|"$/g, "");
      let ext = "";

      try {
        ext = file.split(".").slice(-1)[0];
      } catch (e) {}

      if (file.endsWith("/")) {
        ext = "folder";
      }

      return {
        name: file,
        icon: `fig://icon?type=${ext}&color=ff0000&badge=${item.working}`,
        description: "Changed tracked files",
        // If the current file already is already added
        // we want to lower the priority
        priority: context.some((ctx) => ctx.includes(file)) ? 50 : 100,
      };
    }),
  ];
};

interface PostProcessBranchesOptions {
  insertWithoutRemotes?: true;
}

const postProcessBranches =
  (options: PostProcessBranchesOptions = {}): Fig.Generator["postProcess"] =>
  (out) => {
    const { insertWithoutRemotes = false } = options;

    const output = filterMessages(out);

    if (output.startsWith("fatal:")) {
      return [];
    }

    const seen = new Set<string>();
    return output
      .split("\n")
      .filter((line) => !line.trim().startsWith("HEAD"))
      .map((branch) => {
        let name = branch.trim();
        const parts = branch.match(/\S+/g);
        if (parts && parts.length > 1) {
          if (parts[0] === "*") {
            // We are in a detached HEAD state
            if (branch.includes("HEAD detached")) {
              return null;
            }
            // Current branch
            return {
              name: branch.replace(/^\*\s*/, "").trim(),
              description: "Current branch",
              priority: 100,
              icon: "⭐️",
            };
          } else if (parts[0] === "+") {
            // Branch checked out in another worktree.
            name = branch.replace(/^\+\s*/, "").trim();
          }
        }

        let description = "Branch";

        if (insertWithoutRemotes && name.startsWith("remotes/")) {
          name = name.slice(name.indexOf("/", 8) + 1);
          description = "Remote branch";
        }

        const space = name.indexOf(" ");
        if (space !== -1) {
          name = name.slice(0, space);
        }

        return {
          name,
          description,
          icon: "fig://icon?type=git",
          priority: 75,
        };
      })
      .filter((suggestion) => {
        if (!suggestion) return false;
        if (seen.has(suggestion.name)) return false;
        seen.add(suggestion.name);
        return true;
      });
  };

const getRemoteHostname = (url: string): string => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    // SCP-like git remote: [user@]host:path
    const match = url.match(/^(?:[^@]+@)?([^:/]+):/);
    return match ? match[1].toLowerCase() : "";
  }
};

const matchesHost = (host: string, domain: string): boolean =>
  host === domain || host.endsWith(`.${domain}`);

export const gitGenerators: Record<string, Fig.Generator> = {
  // Commit history
  commits: {
    script: ["git", "--no-optional-locks", "log", "--oneline"],
    postProcess: function (out) {
      const output = filterMessages(out);

      if (output.startsWith("fatal:")) {
        return [];
      }

      return output.split("\n").map((line) => {
        return {
          name: line.substring(0, 7),
          icon: "fig://icon?type=node",
          description: line.substring(7),
        };
      });
    },
  },

  // user aliases
  aliases: {
    script: ["git", "--no-optional-locks", "config", "--get-regexp", "^alias."],
    cache: {
      strategy: "stale-while-revalidate",
    },
    postProcess: (out) => {
      const suggestions = out.split("\n").map((aliasLine) => {
        const [name, ...parts] = aliasLine.slice("alias.".length).split(" ");
        const value = parts.join(" ");
        return {
          name,
          description: `Alias for '${value}'`,
          icon: "fig://icon?type=commandkey",
        };
      });
      const seen = new Set();
      return suggestions.filter((suggestion) => {
        if (seen.has(suggestion.name)) {
          return false;
        }
        seen.add(suggestion.name);
        return true;
      });
    },
  },

  revs: {
    script: ["git", "rev-list", "--all", "--oneline"],
    postProcess: function (out) {
      const output = filterMessages(out);

      if (output.startsWith("fatal:")) {
        return [];
      }

      return output.split("\n").map((line) => {
        return {
          name: line.substring(0, 7),
          icon: "fig://icon?type=node",
          description: line.substring(7),
        };
      });
    },
  },

  // Saved stashes
  // TODO: maybe only print names of stashes
  stashes: {
    script: ["git", "--no-optional-locks", "stash", "list"],
    postProcess: function (out) {
      const output = filterMessages(out);

      if (output.startsWith("fatal:")) {
        return [];
      }

      return output.split("\n").map((file) => {
        return {
          // account for conventional commit messages
          name: file.split(":").slice(2).join(":"),
          insertValue: file.split(":")[0],
          icon: `fig://icon?type=node`,
        };
      });
    },
  },

  // Tree-ish
  // This needs to be fleshed out properly....
  // e.g. what is difference to commit-ish?
  // Refer to this:https://stackoverflow.com/questions/23303549/what-are-commit-ish-and-tree-ish-in-git/40910185
  // https://mirrors.edge.kernel.org/pub/software/scm/git/docs/#_identifier_terminology

  treeish: {
    script: ["git", "--no-optional-locks", "diff", "--cached", "--name-only"],
    postProcess: function (out, tokens) {
      const output = filterMessages(out);

      if (output.startsWith("fatal:")) {
        return [];
      }

      return output.split("\n").map((file) => {
        return {
          name: file,
          insertValue: (!tokens.includes("--") ? "-- " : "") + file,
          icon: `fig://icon?type=file`,
          description: "Staged file",
        };
      });
    },
  },

  // All branches
  remoteLocalBranches: {
    script: [
      "git",
      "--no-optional-locks",
      "branch",
      "-a",
      "--no-color",
      "--sort=-committerdate",
    ],
    postProcess: postProcessBranches({ insertWithoutRemotes: true }),
  },

  localBranches: {
    script: [
      "git",
      "--no-optional-locks",
      "branch",
      "--no-color",
      "--sort=-committerdate",
    ],
    postProcess: postProcessBranches({ insertWithoutRemotes: true }),
  },

  // custom generator to display local branches by default or
  // remote branches if '-r' flag is used. See branch -d for use
  localOrRemoteBranches: {
    custom: async (tokens, executeShellCommand) => {
      const pp = postProcessBranches({ insertWithoutRemotes: true });
      if (tokens.includes("-r")) {
        return pp?.(
          (
            await executeShellCommand({
              command: "git",
              args: [
                "--no-optional-locks",
                "-r",
                "--no-color",
                "--sort=-committerdate",
              ],
            })
          ).stdout,
          tokens,
        );
      } else {
        return pp?.(
          (
            await executeShellCommand({
              command: "git",
              args: [
                "--no-optional-locks",
                "branch",
                "--no-color",
                "--sort=-committerdate",
              ],
            })
          ).stdout,
          tokens,
        );
      }
    },
  },

  remotes: {
    script: ["git", "--no-optional-locks", "remote", "-v"],
    postProcess: function (out) {
      const remoteURLs = out
        .split("\n")
        .reduce<Record<string, string>>((dict, line) => {
          const pair = line.split("\t");
          const remote = pair[0];
          const url = pair[1].split(" ")[0];

          dict[remote] = url;
          return dict;
        }, {});

      return Object.keys(remoteURLs).map((remote) => {
        const host = getRemoteHostname(remoteURLs[remote] ?? "");
        let icon = "box";
        if (matchesHost(host, "github.com")) {
          icon = "github";
        } else if (matchesHost(host, "gitlab.com")) {
          icon = "gitlab";
        } else if (matchesHost(host, "heroku.com")) {
          icon = "heroku";
        }
        return {
          name: remote,
          icon: `fig://icon?type=${icon}`,
          description: "Remote",
        };
      });
    },
  },

  tags: {
    script: [
      "git",
      "--no-optional-locks",
      "tag",
      "--list",
      "--sort=-committerdate",
    ],
    postProcess: function (output) {
      return output.split("\n").map((tag) => ({
        name: tag,
        icon: "🏷️",
      }));
    },
  },

  // Files for staging
  files_for_staging: {
    script: ["git", "--no-optional-locks", "status", "--short"],
    postProcess: (out, context) => {
      // This whole function is a mess

      const output = filterMessages(out);

      if (output.startsWith("fatal:")) {
        return [];
      }
      let files = output.split("\n").map((file) => {
        // From "git --no-optional-locks status --short"
        // M  dev/github.ts // test file that was added
        //  M dev/kubectl.ts // test file that was not added
        // A  test2.txt // new added and tracked file
        // ?? test.txt // new untracked file
        const alreadyAdded = ["M", "A"].includes(file.charAt(0));

        file = file.trim();
        const arr = file.split(" ");

        return {
          working: arr[0],
          file: arr.slice(1).join(" ").trim(),
          alreadyAdded,
        };
      });

      const paths = output.split("\n").map((file) => {
        const arr = file
          .slice(0, file.lastIndexOf("/") + 1)
          .trim()
          .split(" ");
        return arr.slice(1).join(" ").trim();
      });

      const dirArr = [];
      if (paths.length >= 2) {
        let currentDir = paths[0];
        let count = 1;
        for (let i = 1; i < paths.length; i++) {
          if (paths[i].includes(currentDir) && i + 1 !== paths.length) {
            count++;
          } else {
            if (count >= 2) {
              dirArr.push(currentDir);
            }
            count = 1;
          }
          currentDir = paths[i];
        }
      }

      // Filter out the files that the user has already input in the current edit buffer
      files = files.filter((item) => {
        const file = item.file.replace(/^"|"$/g, "");
        return !context.some((ctx) => {
          return (
            ctx === file ||
            // Need to add support for proper globbing one day
            (ctx.endsWith("*") && file.startsWith(ctx.slice(0, -1))) ||
            (ctx.startsWith("*") && file.endsWith(ctx.slice(1)))
          );
        });
      });

      return [
        ...dirArr.map((name) => {
          return {
            name: name + "*",
            description: "Wildcard",
            icon: "fig://icon?type=asterisk",
          };
        }),
        ...files.map((item) => {
          const file = item.file.replace(/^"|"$/g, "");
          let ext = "";
          try {
            ext = file.split(".").slice(-1)[0];
          } catch (e) {}

          if (file.endsWith("/")) {
            ext = "folder";
          }

          // If the current file is already added
          // we want to lower the priority
          const priority = item.alreadyAdded ? 50 : 100;
          return {
            name: file,
            icon: `fig://icon?type=${ext}&color=ff0000&badge=${item.working}`,
            description: "Changed file",
            priority,
          };
        }),
      ];
    },
  },

  getStagedFiles: {
    script: [
      "bash",
      "-c",
      "git --no-optional-locks status --short | sed -ne '/^M /p' -e '/A /p'",
    ],
    postProcess: postProcessTrackedFiles,
  },

  getUnstagedFiles: {
    script: ["git", "--no-optional-locks", "diff", "--name-only"],
    splitOn: "\n",
  },

  getChangedTrackedFiles: {
    script: function (context) {
      if (context.includes("--staged") || context.includes("--cached")) {
        return [
          "bash",
          "-c",
          `git --no-optional-locks status --short | sed -ne '/^M /p' -e '/A /p'`,
        ];
      } else {
        return [
          "bash",
          "-c",
          `git --no-optional-locks status --short | sed -ne '/M /p' -e '/A /p'`,
        ];
      }
    },
    postProcess: postProcessTrackedFiles,
  },
};
