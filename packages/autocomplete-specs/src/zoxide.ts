const completion: Fig.Spec = {
  name: "zoxide",
  description: "A smarter cd command for your terminal",
  subcommands: [
    {
      name: "add",
      description: "Add a new directory or increment its rank",
      options: [
        {
          name: ["-s", "--score"],
          description:
            "The rank to increment the entry if it exists or initialize it with if it doesn't",
          args: {
            name: "score",
          },
        },
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
        {
          name: ["-V", "--version"],
          description: "Print version information",
        },
      ],
      args: {
        name: "paths",
        isVariadic: true,
        template: "folders",
      },
    },
    {
      name: "edit",
      description: "Edit the database",
      options: [
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
        {
          name: ["-V", "--version"],
          description: "Print version information",
        },
      ],
    },
    {
      name: "import",
      description: "Import entries from another application",
      subcommands: [
        {
          name: "atuin",
          description: "Import from atuin",
          args: { name: "path", isOptional: true, template: "filepaths" },
        },
        {
          name: "autojump",
          description: "Import from autojump",
          args: { name: "path", template: "filepaths" },
        },
        {
          name: "fasd",
          description: "Import from fasd",
          args: { name: "path", template: "filepaths" },
        },
        {
          name: "z",
          description: "Import from z",
          args: { name: "path", template: "filepaths" },
        },
        {
          name: "z.lua",
          description: "Import from z.lua",
          args: { name: "path", template: "filepaths" },
        },
        {
          name: "zsh-z",
          description: "Import from zsh-z",
          args: { name: "path", template: "filepaths" },
        },
      ],
      options: [
        {
          name: "--merge",
          description: "Merge into existing database",
        },
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
        {
          name: ["-V", "--version"],
          description: "Print version information",
        },
      ],
    },
    {
      name: "init",
      description: "Generate shell configuration",
      options: [
        {
          name: "--cmd",
          description: "Changes the prefix of the `z` and `zi` commands",
          args: {
            name: "cmd",
            isOptional: true,
          },
        },
        {
          name: "--hook",
          description:
            "Changes how often zoxide increments a directory's score",
          args: {
            name: "hook",
            isOptional: true,
            suggestions: ["none", "prompt", "pwd"],
          },
        },
        {
          name: "--no-cmd",
          description:
            "Prevents zoxide from defining the `z` and `zi` commands",
        },
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
        {
          name: ["-V", "--version"],
          description: "Print version information",
        },
      ],
      args: {
        name: "shell",
        suggestions: [
          "bash",
          "elvish",
          "fish",
          "nushell",
          "posix",
          "powershell",
          "tcsh",
          "xonsh",
          "zsh",
        ],
      },
    },
    {
      name: "query",
      description: "Search for a directory in the database",
      options: [
        {
          name: "--exclude",
          description: "Exclude a path from results",
          args: {
            name: "exclude",
            isOptional: true,
            template: "folders",
          },
        },
        {
          name: "--base-dir",
          description: "Only search within this directory",
          args: {
            name: "path",
            template: "folders",
          },
        },
        {
          name: ["-a", "--all"],
          description: "Show unavailable directories",
        },
        {
          name: ["-i", "--interactive"],
          description: "Use interactive selection",
          exclusiveOn: ["-l", "--list"],
        },
        {
          name: ["-l", "--list"],
          description: "List all matching directories",
          exclusiveOn: ["-i", "--interactive"],
        },
        {
          name: ["-s", "--score"],
          description: "Print score with results",
        },
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
        {
          name: ["-V", "--version"],
          description: "Print version information",
        },
      ],
      args: {
        name: "keywords",
        isOptional: true,
      },
    },
    {
      name: "remove",
      description: "Remove a directory from the database",
      options: [
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
        {
          name: ["-V", "--version"],
          description: "Print version information",
        },
      ],
      args: {
        name: "paths",
        isOptional: true,
        isVariadic: true,
        template: "folders",
      },
    },
  ],
  options: [
    {
      name: ["-h", "--help"],
      description: "Print help information",
    },
    {
      name: ["-V", "--version"],
      description: "Print version information",
    },
  ],
};

export default completion;
