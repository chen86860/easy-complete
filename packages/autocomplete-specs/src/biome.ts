// Covers Biome 2.6.x CLI.
const commonDiagnosticOptions: Fig.Option[] = [
  {
    name: "--colors",
    description: "Controls ANSI styling",
    requiresSeparator: "=",
    args: {
      name: "mode",
      suggestions: ["off", "force"],
    },
  },
  {
    name: "--use-server",
    description: "Connect to a running instance of the Biome daemon server",
  },
  {
    name: "--verbose",
    description: "Show additional diagnostic details and processed files",
  },
  {
    name: "--config-path",
    description: "Path to the configuration file or directory",
    requiresSeparator: "=",
    args: {
      name: "path",
      template: ["filepaths", "folders"],
    },
  },
  {
    name: "--max-diagnostics",
    description: "Limit the number of diagnostics displayed",
    requiresSeparator: "=",
    args: {
      name: "count",
      suggestions: ["none", "20", "50", "100"],
    },
  },
  {
    name: "--skip-parse-errors",
    description: "Skip files containing syntax errors",
  },
  {
    name: "--no-errors-on-unmatched",
    description: "Do not emit an error when no files are processed",
  },
  {
    name: "--error-on-warnings",
    description:
      "Exit with an error status if any warning diagnostics are emitted",
  },
  {
    name: "--reporter",
    description: "Change how diagnostics and the run summary are written",
    requiresSeparator: "=",
    args: {
      name: "reporter",
      suggestions: [
        "default",
        "concise",
        "summary",
        "json",
        "json-pretty",
        "github",
        "gitlab",
        "junit",
        "checkstyle",
        "rdjson",
        "sarif",
      ],
    },
  },
  {
    name: "--reporter-file",
    description: "Write the reporter output to a file",
    requiresSeparator: "=",
    args: {
      name: "path",
      template: "filepaths",
    },
  },
  {
    name: "--diagnostic-level",
    description: "Minimum diagnostic severity to display",
    requiresSeparator: "=",
    args: {
      name: "level",
      suggestions: ["info", "warn", "error"],
    },
  },
  {
    name: "--log-file",
    description: "Write internal CLI logs to this file",
    requiresSeparator: "=",
    args: {
      name: "path",
      template: "filepaths",
    },
  },
  {
    name: "--log-level",
    description: "Set the internal CLI logging level",
    requiresSeparator: "=",
    args: {
      name: "level",
      suggestions: ["none", "tracing", "debug", "info", "warn", "error"],
    },
  },
  {
    name: "--log-kind",
    description: "Select the internal CLI log format",
    requiresSeparator: "=",
    args: {
      name: "kind",
      suggestions: ["pretty", "compact", "json"],
    },
  },
  {
    name: ["-h", "--help"],
    description: "Print help information",
  },
];

const vcsFilterOptions: Fig.Option[] = [
  {
    name: "--staged",
    description: "Process only files staged in Git",
  },
  {
    name: "--changed",
    description: "Process only files changed since the target ref",
  },
  {
    name: "--since",
    description: "Base Git ref used with --changed",
    requiresSeparator: "=",
    args: {
      name: "ref",
    },
  },
];

const ruleFilterOptions: Fig.Option[] = [
  {
    name: "--only",
    description:
      "Run only the specified rule, group, domain, action, or plugin",
    isRepeatable: true,
    requiresSeparator: "=",
    args: {
      name: "selector",
    },
  },
  {
    name: "--skip",
    description: "Skip the specified rule, group, domain, action, or plugin",
    isRepeatable: true,
    requiresSeparator: "=",
    args: {
      name: "selector",
    },
  },
  {
    name: "--profile-rules",
    description: "Print a summary of time spent per lint rule",
  },
];

const boolSuggestions = ["true", "false"];

const formatStyleOptions: Fig.Option[] = [
  {
    name: "--format-with-errors",
    description: "Allow formatting files that contain syntax errors",
    requiresSeparator: "=",
    args: {
      name: "bool",
      suggestions: boolSuggestions,
    },
  },
  {
    name: "--indent-style",
    description: "Use tabs or spaces for indentation",
    requiresSeparator: "=",
    args: {
      name: "style",
      suggestions: ["tab", "space"],
    },
  },
  {
    name: "--indent-width",
    description: "Set the indentation width (0-24)",
    requiresSeparator: "=",
    args: {
      name: "number",
      suggestions: ["2", "4"],
    },
  },
  {
    name: "--line-ending",
    description: "Select the line ending style",
    requiresSeparator: "=",
    args: {
      name: "ending",
      suggestions: ["lf", "crlf", "cr", "auto"],
    },
  },
  {
    name: "--line-width",
    description: "Set the preferred maximum line width (1-320)",
    requiresSeparator: "=",
    args: {
      name: "number",
      suggestions: ["80", "100", "120"],
    },
  },
  {
    name: "--use-editorconfig",
    description: "Load formatter settings from .editorconfig",
    requiresSeparator: "=",
    args: {
      name: "bool",
      suggestions: boolSuggestions,
    },
  },
];

const pathsArg: Fig.Arg = {
  name: "path",
  description: "Files or directories to process",
  isOptional: true,
  isVariadic: true,
  template: ["filepaths", "folders"],
};

const completionSpec: Fig.Spec = {
  name: "biome",
  description: "Fast formatter, linter, and analyzer for web projects",
  subcommands: [
    {
      name: "check",
      description:
        "Check specified files for formatting, linting, and assist actions",
      options: [
        {
          name: "--write",
          description: "Apply safe fixes and formatting to files",
        },
        {
          name: "--unsafe",
          description: "Also apply unsafe fixes when used with --write",
        },
        {
          name: "--watch",
          description: "Watch files and re-run on changes",
        },
        {
          name: "--formatter-enabled",
          description: "Enable or disable the formatter",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        {
          name: "--linter-enabled",
          description: "Enable or disable the linter",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        {
          name: "--assist-enabled",
          description: "Enable or disable assist actions",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        {
          name: "--enforce-assist",
          description: "Error if assist actions are not applied",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        ...vcsFilterOptions,
        ...ruleFilterOptions,
        ...formatStyleOptions,
        ...commonDiagnosticOptions,
      ],
      args: pathsArg,
    },
    {
      name: "lint",
      description: "Run the linter on the specified files",
      options: [
        {
          name: "--write",
          description: "Apply safe fixes to files",
        },
        {
          name: "--unsafe",
          description: "Also apply unsafe fixes when used with --write",
        },
        {
          name: "--suppress",
          description: "Suppress existing lint diagnostics with comments",
        },
        {
          name: "--reason",
          description: "Explanation added to suppression comments",
          requiresSeparator: "=",
          args: { name: "reason" },
        },
        {
          name: "--watch",
          description: "Watch files and re-run on changes",
        },
        ...vcsFilterOptions,
        ...ruleFilterOptions,
        ...commonDiagnosticOptions,
      ],
      args: pathsArg,
    },
    {
      name: "format",
      description: "Format the specified files",
      options: [
        {
          name: "--write",
          description: "Write formatted output back to files",
        },
        {
          name: "--watch",
          description: "Watch files and re-format on changes",
        },
        {
          name: "--stdin-file-path",
          description: "File path used when formatting input from stdin",
          requiresSeparator: "=",
          args: { name: "path", template: "filepaths" },
        },
        ...vcsFilterOptions,
        ...formatStyleOptions,
        ...commonDiagnosticOptions,
      ],
      args: pathsArg,
    },
    {
      name: "ci",
      description:
        "Run formatting, linting, and assist checks in CI without modifying files",
      options: [
        {
          name: "--formatter-enabled",
          description: "Enable or disable the formatter",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        {
          name: "--linter-enabled",
          description: "Enable or disable the linter",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        {
          name: "--assist-enabled",
          description: "Enable or disable assist actions",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        {
          name: "--enforce-assist",
          description: "Error if assist actions are not applied",
          requiresSeparator: "=",
          args: { name: "bool", suggestions: boolSuggestions },
        },
        {
          name: "--changed",
          description: "Process only files changed since the target ref",
        },
        {
          name: "--since",
          description: "Base Git ref used with --changed",
          requiresSeparator: "=",
          args: { name: "ref" },
        },
        ...ruleFilterOptions,
        ...formatStyleOptions,
        ...commonDiagnosticOptions,
      ],
      args: pathsArg,
    },
    {
      name: "init",
      description:
        "Create a default Biome configuration file in the current directory",
      options: [
        {
          name: "--jsonc",
          description: "Create biome.jsonc instead of biome.json",
        },
        {
          name: "--git",
          description: "Enable Git VCS integration and respect ignore files",
        },
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
      ],
    },
    {
      name: "migrate",
      description:
        "Update Biome configuration or import settings from Prettier, ESLint, or Stylelint",
      subcommands: [
        {
          name: "prettier",
          description:
            "Import Prettier configuration and ignore settings into Biome",
          options: [
            { name: "--write", description: "Write migrated settings to disk" },
            ...commonDiagnosticOptions,
          ],
        },
        {
          name: "eslint",
          description:
            "Import ESLint configuration and ignore settings into Biome",
          options: [
            { name: "--write", description: "Write migrated settings to disk" },
            {
              name: "--include-inspired",
              description: "Include Biome rules inspired by ESLint rules",
            },
            {
              name: "--include-nursery",
              description: "Include nursery Biome rules during migration",
            },
            ...commonDiagnosticOptions,
          ],
        },
        {
          name: "stylelint",
          description:
            "Import Stylelint configuration and ignore settings into Biome",
          options: [
            { name: "--write", description: "Write migrated settings to disk" },
            ...commonDiagnosticOptions,
          ],
        },
      ],
      options: [
        {
          name: ["--write", "--fix"],
          description: "Apply the proposed migration or imported settings",
        },
        ...commonDiagnosticOptions,
      ],
    },
    {
      name: "explain",
      description:
        "Print documentation for a lint rule or the daemon log directory",
      args: {
        name: "name",
        description: "Lint rule name or daemon-logs",
        suggestions: ["daemon-logs"],
      },
      options: [
        {
          name: ["-h", "--help"],
          description: "Print help information",
        },
      ],
    },
    {
      name: "search",
      description: "Find code matching a GritQL pattern (experimental)",
      options: [
        {
          name: ["-l", "--language"],
          description: "Target language for the GritQL pattern",
          requiresSeparator: "=",
          args: {
            name: "language",
            suggestions: ["css", "javascript", "json"],
          },
        },
        ...commonDiagnosticOptions,
      ],
      args: [
        {
          name: "pattern",
          description: "GritQL pattern to search for",
        },
        pathsArg,
      ],
    },
    {
      name: "inspect",
      description: "Inspect Biome state without modifying files",
      subcommands: [
        {
          name: "config",
          description: "Print the final resolved Biome configuration",
          options: commonDiagnosticOptions,
        },
        {
          name: "file",
          description: "Print development information (such as CST) for a file",
          args: {
            name: "path",
            template: "filepaths",
          },
          options: commonDiagnosticOptions,
        },
      ],
      options: commonDiagnosticOptions,
    },
    {
      name: "rage",
      description: "Print a troubleshooting report for bug reports",
      options: [
        {
          name: "--daemon-logs",
          description: "Include the latest daemon server log",
        },
        {
          name: "--formatter",
          description: "Include loaded formatter settings",
        },
        {
          name: "--linter",
          description: "Include loaded linter settings and enabled rules",
        },
        ...commonDiagnosticOptions,
      ],
    },
    {
      name: "start",
      description: "Start the Biome daemon server",
      options: commonDiagnosticOptions,
    },
    {
      name: "stop",
      description: "Stop the Biome daemon server if it is running",
      options: [
        { name: ["-h", "--help"], description: "Print help information" },
      ],
    },
    {
      name: "lsp-proxy",
      description: "Forward LSP messages between stdin/stdout and the daemon",
      options: commonDiagnosticOptions,
    },
    {
      name: "clean",
      description: "Remove Biome daemon server log files",
      options: [
        { name: ["-h", "--help"], description: "Print help information" },
      ],
    },
    {
      name: "upgrade",
      description: "Upgrade Biome to the latest stable version",
      options: [
        { name: ["-h", "--help"], description: "Print help information" },
      ],
    },
    {
      name: "version",
      description: "Print Biome CLI and daemon server version information",
      options: [
        { name: ["-h", "--help"], description: "Print help information" },
      ],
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

export default completionSpec;
