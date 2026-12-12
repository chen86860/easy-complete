// Covers lazygit CLI flags and the optional initial panel.
const completionSpec: Fig.Spec = {
  name: "lazygit",
  description: "Simple terminal UI for git commands",
  parserDirectives: {
    flagsArePosixNoncompliant: true,
  },
  args: {
    name: "panel",
    isOptional: true,
    suggestions: [
      {
        name: "status",
        description: "Open lazygit focused on the status panel",
      },
      {
        name: "branch",
        description: "Open lazygit focused on the branches panel",
      },
      {
        name: "log",
        description: "Open lazygit focused on the commits log panel",
      },
      {
        name: "stash",
        description: "Open lazygit focused on the stash panel",
      },
    ],
  },
  options: [
    {
      name: ["-p", "--path"],
      description: "Path of the Git repository to open",
      args: {
        name: "path",
        template: "folders",
      },
    },
    {
      name: ["-f", "--filter"],
      description: "Path to filter on in `git log -- <path>` mode",
      args: {
        name: "path",
        template: ["filepaths", "folders"],
      },
    },
    {
      name: ["-g", "--git-dir"],
      description: "Path to the .git directory",
      args: {
        name: "git-dir",
        template: "folders",
      },
    },
    {
      name: ["-w", "--work-tree"],
      description: "Path to the Git working tree",
      args: {
        name: "work-tree",
        template: "folders",
      },
    },
    {
      name: ["-ucf", "--use-config-file"],
      description: "Comma-separated list of custom config files",
      args: {
        name: "files",
        template: "filepaths",
      },
    },
    {
      name: ["-ucd", "--use-config-dir"],
      description: "Override the default configuration directory",
      args: {
        name: "dir",
        template: "folders",
      },
    },
    {
      name: ["-sm", "--screen-mode"],
      description: "Initial screen mode",
      args: {
        name: "mode",
        suggestions: [
          { name: "normal", description: "Normal split layout" },
          { name: "half", description: "Half-screen focused panel" },
          { name: "full", description: "Full-screen focused panel" },
        ],
      },
    },
    {
      name: ["-d", "--debug"],
      description: "Run in debug mode with logging",
    },
    {
      name: ["-l", "--logs"],
      description: "Tail lazygit logs",
    },
    {
      name: ["-c", "--config"],
      description: "Print the default configuration",
    },
    {
      name: ["-cd", "--print-config-dir"],
      description: "Print the configuration directory",
    },
    {
      name: "--profile",
      description: "Start the profiler and serve it on http port 6060",
    },
    {
      name: ["-v", "--version"],
      description: "Print the current version",
    },
    {
      name: ["-h", "--help"],
      description: "Display help",
    },
  ],
};

export default completionSpec;
