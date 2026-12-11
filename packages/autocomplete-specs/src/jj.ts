// Covers Jujutsu (`jj`) modern VCS CLI.

const extractRepository = (tokens: string[]): string | undefined => {
  let repo: string | undefined;
  const limit = Math.max(0, tokens.length - 1);
  for (let i = 1; i < limit; i++) {
    const token = tokens[i];
    if (token === "--") {
      break;
    }
    if (token === "-R" || token === "--repository") {
      if (i + 1 < limit) {
        repo = tokens[i + 1];
        i += 1;
      }
    } else if (token.startsWith("--repository=")) {
      repo = token.slice("--repository=".length);
    } else if (token.startsWith("-R=")) {
      repo = token.slice("-R=".length);
    } else if (token.startsWith("-R") && token.length > 2) {
      repo = token.slice(2);
    }
  }
  return repo || undefined;
};

const jjBaseArgs = (tokens: string[]): string[] => {
  const repo = extractRepository(tokens);
  return repo
    ? ["jj", "--ignore-working-copy", `--repository=${repo}`]
    : ["jj", "--ignore-working-copy"];
};

const bookmarksGenerator: Fig.Generator = {
  script: (tokens) => [
    ...jjBaseArgs(tokens),
    "bookmark",
    "list",
    "-T",
    'name ++ "\\n"',
  ],
  postProcess: (out) =>
    out
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((name) => ({
        name,
        description: "Bookmark",
        icon: "fig://icon?type=git",
      })),
};

const remotesGenerator: Fig.Generator = {
  script: (tokens) => [...jjBaseArgs(tokens), "git", "remote", "list"],
  postProcess: (out) =>
    out
      .split("\n")
      .map((line) => line.trim().split(/\s+/))
      .filter(([name]) => Boolean(name))
      .map(([name, url]) => ({
        name,
        description: url ?? "Git remote",
      })),
};

const revsetSuggestions: Fig.Suggestion[] = [
  { name: "@", description: "Working-copy commit" },
  { name: "@-", description: "Parent of working-copy commit" },
  { name: "@--", description: "Grandparent of working-copy commit" },
  { name: "trunk()", description: "Upstream trunk commit" },
  { name: "root()", description: "Repository root commit" },
  { name: "mine()", description: "Commits authored by you" },
  { name: "bookmarks()", description: "All bookmarked commits" },
  { name: "conflicts()", description: "Commits with conflicts" },
  { name: "mutable()", description: "All mutable commits" },
];

const revsetArg: Fig.Arg = {
  name: "revset",
  suggestions: revsetSuggestions,
  generators: bookmarksGenerator,
};

const pathsArg: Fig.Arg = {
  name: "paths",
  isOptional: true,
  isVariadic: true,
  template: ["filepaths", "folders"],
};

const diffFormatOptions: Fig.Option[] = [
  {
    name: ["-s", "--summary"],
    description: "Show a summary of modified paths",
  },
  { name: "--stat", description: "Show a histogram of changes" },
  { name: "--types", description: "Show file types before and after" },
  { name: "--name-only", description: "Show only modified file paths" },
  { name: "--git", description: "Show a Git-format diff" },
  { name: "--color-words", description: "Show a word-level diff with color" },
  {
    name: "--tool",
    description: "External diff tool to use",
    args: { name: "tool" },
  },
  {
    name: "--context",
    description: "Number of lines of context to show",
    args: { name: "lines" },
  },
];

const globalOptions: Fig.Option[] = [
  {
    name: ["-R", "--repository"],
    description: "Path to repository to operate on",
    isPersistent: true,
    args: { name: "path", template: "folders" },
  },
  {
    name: "--ignore-working-copy",
    description: "Don't snapshot or update the working copy",
    isPersistent: true,
  },
  {
    name: "--ignore-immutable",
    description: "Allow rewriting immutable commits",
    isPersistent: true,
  },
  {
    name: "--at-operation",
    description: "Operation to load the repo at",
    isPersistent: true,
    args: { name: "op" },
  },
  {
    name: "--color",
    description: "When to colorize output",
    isPersistent: true,
    args: {
      name: "when",
      suggestions: ["always", "never", "debug", "auto"],
    },
  },
  {
    name: "--no-pager",
    description: "Disable the pager",
    isPersistent: true,
  },
  {
    name: "--config",
    description: "Additional configuration option (NAME=VALUE)",
    isPersistent: true,
    isRepeatable: true,
    args: { name: "name=value" },
  },
  {
    name: "--config-file",
    description: "Additional configuration file to load",
    isPersistent: true,
    isRepeatable: true,
    args: { name: "path", template: "filepaths" },
  },
  {
    name: ["-h", "--help"],
    description: "Print help",
    isPersistent: true,
  },
];

const completionSpec: Fig.Spec = {
  name: "jj",
  description: "Jujutsu (Git-compatible VCS)",
  options: [
    ...globalOptions,
    {
      name: ["-V", "--version"],
      description: "Print version",
    },
  ],
  subcommands: [
    {
      name: ["status", "st"],
      description: "Show high-level repo status",
      args: pathsArg,
    },
    {
      name: "log",
      description: "Show revision history",
      options: [
        {
          name: ["-r", "--revisions"],
          description: "Which revisions to show",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-n", "--limit"],
          description: "Limit number of revisions to show",
          args: { name: "limit" },
        },
        {
          name: "--reversed",
          description: "Show revisions in the opposite order",
        },
        {
          name: "--no-graph",
          description: "Don't show the graph",
        },
        {
          name: ["-T", "--template"],
          description: "Render each revision using the given template",
          args: { name: "template" },
        },
        {
          name: ["-p", "--patch"],
          description: "Show patch compared to parents",
        },
        ...diffFormatOptions,
      ],
      args: pathsArg,
    },
    {
      name: "diff",
      description: "Compare file contents between two revisions",
      options: [
        {
          name: ["-r", "--revision"],
          description: "Show changes in this revision compared to its parents",
          args: revsetArg,
        },
        {
          name: ["-f", "--from"],
          description: "Show changes from this revision",
          args: revsetArg,
        },
        {
          name: ["-t", "--to"],
          description: "Show changes to this revision",
          args: revsetArg,
        },
        ...diffFormatOptions,
      ],
      args: pathsArg,
    },
    {
      name: "show",
      description: "Show commit description and changes in a revision",
      options: [
        {
          name: ["-T", "--template"],
          description: "Render revision using the given template",
          args: { name: "template" },
        },
        { name: "--no-patch", description: "Do not show the patch" },
        ...diffFormatOptions,
      ],
      args: { ...revsetArg, isOptional: true },
    },
    {
      name: "new",
      description: "Create a new, empty change and edit it in the working copy",
      options: [
        {
          name: ["-m", "--message"],
          description: "The change description to use",
          isRepeatable: true,
          args: { name: "message" },
        },
        {
          name: "--no-edit",
          description: "Do not edit the newly created change",
        },
        {
          name: ["-A", "--insert-after"],
          description: "Insert the new change after the given commit(s)",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-B", "--insert-before"],
          description: "Insert the new change before the given commit(s)",
          isRepeatable: true,
          args: revsetArg,
        },
      ],
      args: {
        ...revsetArg,
        isOptional: true,
        isVariadic: true,
      },
    },
    {
      name: ["commit", "ci"],
      description: "Update the description and create a new change on top",
      options: [
        {
          name: ["-i", "--interactive"],
          description: "Interactively choose which changes to include",
        },
        {
          name: ["-m", "--message"],
          description: "The change description to use",
          isRepeatable: true,
          args: { name: "message" },
        },
        {
          name: "--reset-author",
          description: "Reset the author to the configured user",
        },
        {
          name: "--editor",
          description: "Open an editor to edit the change description",
        },
      ],
      args: pathsArg,
    },
    {
      name: ["describe", "desc"],
      description: "Update the change description or other metadata",
      options: [
        {
          name: ["-m", "--message"],
          description: "The change description to use",
          isRepeatable: true,
          args: { name: "message" },
        },
        {
          name: "--stdin",
          description: "Read the change description from stdin",
        },
        {
          name: "--no-edit",
          description: "Don't open an editor",
        },
        {
          name: "--editor",
          description: "Open an editor even if -m is passed",
        },
        {
          name: "--reset-author",
          description: "Reset the author to the configured user",
        },
        {
          name: "--author",
          description: "Set author to the provided string",
          args: { name: "author" },
        },
      ],
      args: { ...revsetArg, isOptional: true, isVariadic: true },
    },
    {
      name: "edit",
      description: "Set the specified revision as the working-copy revision",
      args: revsetArg,
    },
    {
      name: "next",
      description: "Move the working-copy commit to the child revision",
      options: [
        { name: "--edit", description: "Edit the target revision directly" },
        {
          name: "--conflict",
          description: "Jump to the next conflicted descendant",
        },
      ],
      args: { name: "offset", isOptional: true },
    },
    {
      name: "prev",
      description: "Move the working-copy commit to the parent revision",
      options: [
        { name: "--edit", description: "Edit the target revision directly" },
        {
          name: "--conflict",
          description: "Jump to the previous conflicted ancestor",
        },
      ],
      args: { name: "offset", isOptional: true },
    },
    {
      name: "squash",
      description: "Move changes from a revision into another revision",
      options: [
        {
          name: ["-r", "--revision"],
          description: "Revision to squash into its parent",
          args: revsetArg,
        },
        {
          name: ["-f", "--from"],
          description: "Revision(s) to squash from",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-t", "--into"],
          description: "Revision to squash into",
          args: revsetArg,
        },
        {
          name: ["-m", "--message"],
          description: "Description to use for squashed revision",
          isRepeatable: true,
          args: { name: "message" },
        },
        {
          name: ["-u", "--use-destination-message"],
          description: "Use the description of the destination revision",
        },
        {
          name: ["-i", "--interactive"],
          description: "Interactively choose which parts to squash",
        },
        {
          name: ["-k", "--keep-emptied"],
          description: "Keep source revision even if it becomes empty",
        },
      ],
      args: pathsArg,
    },
    {
      name: "split",
      description: "Split a revision in two",
      options: [
        {
          name: ["-r", "--revision"],
          description: "The revision to split",
          args: revsetArg,
        },
        {
          name: ["-i", "--interactive"],
          description:
            "Interactively choose which parts go in the first commit",
        },
        {
          name: ["-p", "--parallel"],
          description: "Split the revision into two parallel revisions",
        },
      ],
      args: pathsArg,
    },
    {
      name: "rebase",
      description: "Move revisions to different parent(s)",
      options: [
        {
          name: ["-b", "--branch"],
          description:
            "Rebase the whole branch relative to destination's ancestors",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-s", "--source"],
          description:
            "Rebase specified revision(s) together with their descendants",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-r", "--revisions"],
          description:
            "Rebase the given revisions, rebasing descendants onto parents",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-d", "--destination"],
          description: "Revision(s) to rebase onto",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-A", "--insert-after"],
          description: "Revision(s) to insert after",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-B", "--insert-before"],
          description: "Revision(s) to insert before",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: "--skip-emptied",
          description: "Abandon newly empty commits after rebase",
        },
      ],
    },
    {
      name: "abandon",
      description: "Abandon a revision",
      isDangerous: true,
      options: [
        {
          name: "--retain-bookmarks",
          description:
            "Do not delete bookmarks pointing to abandoned revisions",
        },
        {
          name: "--restore-descendants",
          description: "Do not modify the content of the children",
        },
      ],
      args: { ...revsetArg, isOptional: true, isVariadic: true },
    },
    {
      name: "restore",
      description: "Restore paths from another revision",
      options: [
        {
          name: ["-f", "--from"],
          description: "Revision to restore from",
          args: revsetArg,
        },
        {
          name: ["-t", "--to"],
          description: "Revision to restore into",
          args: revsetArg,
        },
        {
          name: ["-c", "--changes-in"],
          description: "Undo the changes in a revision compared to its parents",
          args: revsetArg,
        },
        {
          name: ["-i", "--interactive"],
          description: "Interactively choose which parts to restore",
        },
      ],
      args: pathsArg,
    },
    {
      name: "revert",
      description: "Apply the reverse of the given revision(s)",
      options: [
        {
          name: ["-r", "--revisions"],
          description: "The revision(s) to apply the reverse of",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: ["-d", "--destination"],
          description: "The revision(s) to apply the reverse changes on top of",
          isRepeatable: true,
          args: revsetArg,
        },
      ],
    },
    {
      name: "absorb",
      description:
        "Move changes from a revision into the stack of mutable revisions",
      options: [
        {
          name: ["-f", "--from"],
          description: "Source revision to absorb from",
          args: revsetArg,
        },
        {
          name: ["-t", "--into"],
          description: "Destination revisions to absorb into",
          isRepeatable: true,
          args: revsetArg,
        },
      ],
      args: pathsArg,
    },
    {
      name: "duplicate",
      description: "Create new changes with the same content as existing ones",
      args: { ...revsetArg, isOptional: true, isVariadic: true },
    },
    {
      name: "resolve",
      description: "Resolve a conflicted file with an external merge tool",
      options: [
        {
          name: ["-r", "--revision"],
          description: "Revision to resolve conflicts in",
          args: revsetArg,
        },
        {
          name: ["-l", "--list"],
          description: "List conflicts instead of resolving them",
        },
        {
          name: "--tool",
          description: "Merge tool to use",
          args: { name: "tool" },
        },
      ],
      args: pathsArg,
    },
    {
      name: "fix",
      description: "Update files with formatting fixes or other changes",
      options: [
        {
          name: ["-s", "--source"],
          description:
            "Fix files in the specified revision(s) and their descendants",
          isRepeatable: true,
          args: revsetArg,
        },
        {
          name: "--include-unchanged-files",
          description: "Fix unchanged files in addition to changed ones",
        },
      ],
      args: pathsArg,
    },
    {
      name: "undo",
      description: "Undo an operation (shortcut for `jj op restore`)",
    },
    {
      name: "evolog",
      description: "Show how a change has evolved over time",
      options: [
        {
          name: ["-r", "--revision"],
          description: "Revision to inspect",
          args: revsetArg,
        },
        {
          name: ["-n", "--limit"],
          description: "Limit entries",
          args: { name: "n" },
        },
        { name: ["-p", "--patch"], description: "Show patch between versions" },
      ],
    },
    {
      name: ["bookmark", "b"],
      description: "Manage bookmarks (Git branches)",
      subcommands: [
        {
          name: ["list", "l"],
          description: "List bookmarks and their targets",
          options: [
            {
              name: ["-a", "--all-remotes"],
              description: "Show all tracked and untracked remote bookmarks",
            },
            {
              name: "--remote",
              description: "Show bookmarks for this remote",
              args: { name: "remote", generators: remotesGenerator },
            },
            {
              name: ["-t", "--tracked"],
              description: "Show remote tracked bookmarks only",
            },
            {
              name: ["-c", "--conflicted"],
              description: "Show conflicted bookmarks only",
            },
            {
              name: ["-r", "--revisions"],
              description: "Show bookmarks pointing to these revisions",
              args: revsetArg,
            },
          ],
          args: {
            name: "names",
            isOptional: true,
            isVariadic: true,
            generators: bookmarksGenerator,
          },
        },
        {
          name: ["create", "c"],
          description: "Create a new bookmark",
          options: [
            {
              name: ["-r", "--revision"],
              description: "Target revision",
              args: revsetArg,
            },
          ],
          args: { name: "names", isVariadic: true },
        },
        {
          name: ["set", "s"],
          description:
            "Create or update a bookmark to point to a certain commit",
          options: [
            {
              name: ["-r", "--revision"],
              description: "Target revision",
              args: revsetArg,
            },
            {
              name: ["-B", "--allow-backwards"],
              description: "Allow moving the bookmark backwards or sideways",
            },
          ],
          args: {
            name: "names",
            isVariadic: true,
            generators: bookmarksGenerator,
          },
        },
        {
          name: ["move", "m"],
          description: "Move existing bookmarks to target revision",
          options: [
            {
              name: "--from",
              description: "Move bookmarks from these revisions",
              isRepeatable: true,
              args: revsetArg,
            },
            {
              name: "--to",
              description: "Move bookmarks to this revision",
              args: revsetArg,
            },
            {
              name: ["-B", "--allow-backwards"],
              description: "Allow moving bookmarks backwards or sideways",
            },
          ],
          args: {
            name: "names",
            isOptional: true,
            isVariadic: true,
            generators: bookmarksGenerator,
          },
        },
        {
          name: ["rename", "r"],
          description: "Rename a bookmark",
          args: [
            { name: "old", generators: bookmarksGenerator },
            { name: "new" },
          ],
        },
        {
          name: ["delete", "d"],
          description:
            "Delete an existing bookmark and propagate deletion to remotes",
          isDangerous: true,
          args: {
            name: "names",
            isVariadic: true,
            generators: bookmarksGenerator,
          },
        },
        {
          name: ["forget", "f"],
          description:
            "Forget a bookmark without marking it for deletion on remotes",
          args: {
            name: "names",
            isVariadic: true,
            generators: bookmarksGenerator,
          },
        },
        {
          name: ["track", "t"],
          description: "Start tracking given remote bookmarks",
          args: { name: "bookmark@remote", isVariadic: true },
        },
        {
          name: "untrack",
          description: "Stop tracking given remote bookmarks",
          args: { name: "bookmark@remote", isVariadic: true },
        },
      ],
    },
    {
      name: ["operation", "op"],
      description: "Commands for working with the operation log",
      subcommands: [
        {
          name: "log",
          description: "Show the operation log",
          options: [
            {
              name: ["-n", "--limit"],
              description: "Limit number of operations",
              args: { name: "limit" },
            },
            { name: "--no-graph", description: "Don't show the graph" },
            {
              name: ["-d", "--op-diff"],
              description: "Show changes to the repository at each operation",
            },
          ],
        },
        {
          name: "show",
          description: "Show changes to the repository in an operation",
          args: { name: "operation", isOptional: true },
        },
        {
          name: "restore",
          description:
            "Create a new operation that restores the repo to an earlier state",
          args: { name: "operation" },
        },
        {
          name: "revert",
          description:
            "Create a new operation that reverts an earlier operation",
          args: { name: "operation", isOptional: true },
        },
        {
          name: "diff",
          description:
            "Compare changes to the repository between two operations",
          options: [
            {
              name: ["-f", "--from"],
              description: "From operation",
              args: { name: "op" },
            },
            {
              name: ["-t", "--to"],
              description: "To operation",
              args: { name: "op" },
            },
          ],
        },
        {
          name: "abandon",
          description: "Abandon operation history",
          isDangerous: true,
          args: { name: "operation" },
        },
      ],
    },
    {
      name: "git",
      description: "Commands for working with Git remotes and repositories",
      subcommands: [
        {
          name: "init",
          description: "Create a new Git-backed repo",
          options: [
            {
              name: "--colocate",
              description: "Colocate the Jujutsu repo with the Git repo",
            },
            {
              name: "--git-repo",
              description: "Path to an existing Git repository",
              args: { name: "path", template: "folders" },
            },
          ],
          args: { name: "destination", isOptional: true, template: "folders" },
        },
        {
          name: "clone",
          description: "Create a new repo backed by a clone of a Git repo",
          options: [
            {
              name: "--colocate",
              description: "Colocate the Jujutsu repo with the Git repo",
            },
            {
              name: "--remote",
              description: "Name of the newly created remote",
              args: { name: "name" },
            },
            {
              name: "--depth",
              description: "Create a shallow clone with truncated history",
              args: { name: "depth" },
            },
          ],
          args: [
            { name: "source", description: "Git repository URL or path" },
            { name: "destination", isOptional: true, template: "folders" },
          ],
        },
        {
          name: "fetch",
          description: "Fetch from a Git remote",
          options: [
            {
              name: "--remote",
              description: "Remote(s) to fetch from",
              isRepeatable: true,
              args: { name: "remote", generators: remotesGenerator },
            },
            { name: "--all-remotes", description: "Fetch from all remotes" },
            {
              name: ["-b", "--branch"],
              description: "Fetch only matching branches",
              isRepeatable: true,
              args: { name: "branch" },
            },
          ],
        },
        {
          name: "push",
          description: "Push to a Git remote",
          options: [
            {
              name: "--remote",
              description: "Remote to push to",
              args: { name: "remote", generators: remotesGenerator },
            },
            {
              name: ["-b", "--bookmark"],
              description: "Push only this bookmark",
              isRepeatable: true,
              args: { name: "bookmark", generators: bookmarksGenerator },
            },
            { name: "--all", description: "Push all bookmarks" },
            { name: "--tracked", description: "Push all tracked bookmarks" },
            { name: "--deleted", description: "Push all deleted bookmarks" },
            {
              name: ["-c", "--change"],
              description: "Push this commit by creating a bookmark",
              isRepeatable: true,
              args: revsetArg,
            },
            {
              name: ["-r", "--revisions"],
              description: "Push bookmarks pointing to these revisions",
              isRepeatable: true,
              args: revsetArg,
            },
            { name: "--allow-new", description: "Allow pushing new bookmarks" },
            {
              name: "--allow-empty-description",
              description: "Allow pushing commits with empty descriptions",
            },
            {
              name: "--dry-run",
              description: "Only display what will change on the remote",
            },
          ],
        },
        {
          name: "remote",
          description: "Manage Git remotes",
          subcommands: [
            { name: "list", description: "List Git remotes" },
            {
              name: "add",
              description: "Add a Git remote",
              args: [{ name: "remote" }, { name: "url" }],
            },
            {
              name: "remove",
              description: "Remove a Git remote",
              isDangerous: true,
              args: { name: "remote", generators: remotesGenerator },
            },
            {
              name: "rename",
              description: "Rename a Git remote",
              args: [
                { name: "old", generators: remotesGenerator },
                { name: "new" },
              ],
            },
            {
              name: "set-url",
              description: "Set the URL of a Git remote",
              args: [
                { name: "remote", generators: remotesGenerator },
                { name: "url" },
              ],
            },
          ],
        },
        {
          name: "import",
          description:
            "Update repo with changes made in the underlying Git repo",
        },
        {
          name: "export",
          description:
            "Update the underlying Git repo with changes made in the repo",
        },
        {
          name: "root",
          description: "Show the underlying Git directory of a repository",
        },
      ],
    },
    {
      name: "file",
      description: "File operations",
      subcommands: [
        {
          name: "list",
          description: "List files in a revision",
          args: pathsArg,
        },
        {
          name: "show",
          description: "Print contents of files in a revision",
          args: pathsArg,
        },
        {
          name: "annotate",
          description:
            "Show the source change for each line of the target file",
          args: { name: "path", template: "filepaths" },
        },
        {
          name: "track",
          description: "Start tracking specified paths in the working copy",
          args: pathsArg,
        },
        {
          name: "untrack",
          description: "Stop tracking specified paths in the working copy",
          args: pathsArg,
        },
        {
          name: "chmod",
          description: "Set or clear the executable bit on paths",
          args: [
            { name: "mode", suggestions: ["n", "x"] },
            { name: "paths", isVariadic: true, template: "filepaths" },
          ],
        },
      ],
    },
    {
      name: "workspace",
      description: "Commands for working with workspaces",
      subcommands: [
        { name: "list", description: "List workspaces" },
        {
          name: "add",
          description: "Add a workspace",
          options: [
            {
              name: "--name",
              description: "Name for the workspace",
              args: { name: "name" },
            },
            {
              name: ["-r", "--revision"],
              description: "Parent revision(s)",
              isRepeatable: true,
              args: revsetArg,
            },
          ],
          args: { name: "destination", template: "folders" },
        },
        {
          name: "forget",
          description: "Stop tracking a workspace's working-copy commit",
          args: { name: "workspaces", isOptional: true, isVariadic: true },
        },
        {
          name: "rename",
          description: "Rename the current workspace",
          args: { name: "new-name" },
        },
        {
          name: "root",
          description: "Show the current workspace root directory",
        },
        {
          name: "update-stale",
          description: "Update a workspace that has become stale",
        },
      ],
    },
    {
      name: "config",
      description: "Manage config options",
      subcommands: [
        {
          name: "list",
          description: "List variables set in config files",
          options: [
            {
              name: "--include-defaults",
              description: "Include default values",
            },
            { name: "--user", description: "Target user-level config" },
            { name: "--repo", description: "Target repo-level config" },
          ],
          args: { name: "name", isOptional: true },
        },
        {
          name: "get",
          description: "Get the value of a given config option",
          args: { name: "name" },
        },
        {
          name: "set",
          description: "Update config file to set the given option",
          options: [
            { name: "--user", description: "Target user-level config" },
            { name: "--repo", description: "Target repo-level config" },
          ],
          args: [{ name: "name" }, { name: "value" }],
        },
        {
          name: "unset",
          description: "Update config file to unset the given option",
          options: [
            { name: "--user", description: "Target user-level config" },
            { name: "--repo", description: "Target repo-level config" },
          ],
          args: { name: "name" },
        },
        {
          name: "edit",
          description: "Start an editor on a jj config file",
          options: [
            { name: "--user", description: "Edit user-level config" },
            { name: "--repo", description: "Edit repo-level config" },
          ],
        },
        {
          name: "path",
          description: "Print the paths to the config files",
          options: [
            { name: "--user", description: "Print user-level config path" },
            { name: "--repo", description: "Print repo-level config path" },
          ],
        },
      ],
    },
    {
      name: "tag",
      description: "Manage tags",
      subcommands: [
        { name: "list", description: "List tags and their targets" },
      ],
    },
    {
      name: "sign",
      description: "Cryptographically sign a revision",
      options: [
        {
          name: ["-r", "--revisions"],
          description: "Revisions to sign",
          isRepeatable: true,
          args: revsetArg,
        },
      ],
    },
    {
      name: "unsign",
      description: "Drop a cryptographic signature",
      options: [
        {
          name: ["-r", "--revisions"],
          description: "Revisions to unsign",
          isRepeatable: true,
          args: revsetArg,
        },
      ],
    },
    {
      name: "version",
      description: "Display version information",
    },
  ],
};

export default completionSpec;
