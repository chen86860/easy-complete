// Covers OpenCode CLI v2.5.x.
const serverConnectionOptions: Fig.Option[] = [
  {
    name: "--standalone",
    description: "Run with a private server instead of the background service",
  },
  {
    name: "--server",
    description: "Connect to a server URL instead of the background service",
    args: {
      name: "url",
    },
  },
];

const globalOptions: Fig.Option[] = [
  {
    name: ["-h", "--help"],
    description: "Show help information",
    isPersistent: true,
  },
  {
    name: ["-v", "--version"],
    description: "Show version information",
    isPersistent: true,
  },
  {
    name: "--wizard",
    description: "Start wizard mode for a command",
    isPersistent: true,
  },
  {
    name: "--completions",
    description: "Print shell completion script",
    isPersistent: true,
    args: {
      name: "shell",
      suggestions: ["bash", "zsh", "fish", "powershell", "sh", "pwsh"],
    },
  },
  {
    name: "--log-level",
    description: "Set the minimum log level",
    isPersistent: true,
    args: {
      name: "level",
      suggestions: [
        "all",
        "trace",
        "debug",
        "info",
        "warn",
        "warning",
        "error",
        "fatal",
        "none",
      ],
    },
  },
  {
    name: "--print-logs",
    description: "Print logs to stderr (server logs require --standalone)",
    isPersistent: true,
  },
];

const completionSpec: Fig.Spec = {
  name: "opencode",
  description: "OpenCode AI coding agent CLI",
  args: {
    name: "directory",
    description: "Directory to start OpenCode in",
    isOptional: true,
    template: "folders",
  },
  options: [
    ...serverConnectionOptions,
    {
      name: "--auto",
      description: "Auto-approve permissions that are not explicitly denied",
    },
    {
      name: ["-c", "--continue"],
      description: "Continue the last session",
    },
    {
      name: ["-s", "--session"],
      description: "Session ID to continue or create",
      args: {
        name: "session-id",
      },
    },
    {
      name: ["-p", "--prompt"],
      description: "Prompt to use",
      args: {
        name: "prompt",
      },
    },
    ...globalOptions,
  ],
  subcommands: [
    {
      name: "run",
      description: "Run OpenCode with a message",
      options: [
        ...serverConnectionOptions,
        {
          name: ["-c", "--continue"],
          description: "Continue the last session",
        },
        {
          name: ["-s", "--session"],
          description: "Session ID to continue or create",
          args: { name: "session-id" },
        },
        {
          name: "--fork",
          description: "Fork the session before continuing",
        },
        {
          name: ["-w", "--worktree"],
          description: "Start a new session in a new git worktree",
          args: {
            name: "name",
            isOptional: true,
          },
        },
        {
          name: ["-m", "--model"],
          description: "Model to use (provider/model#variant)",
          args: { name: "model" },
        },
        {
          name: "--agent",
          description: "Agent to use",
          args: { name: "agent" },
        },
        {
          name: "--format",
          description: "Output format",
          args: {
            name: "format",
            suggestions: ["default", "json"],
          },
        },
        {
          name: ["-f", "--file"],
          description: "File to attach to the message",
          isRepeatable: true,
          args: {
            name: "file",
            template: "filepaths",
          },
        },
        {
          name: "--title",
          description: "Session title",
          args: { name: "title" },
        },
        {
          name: "--archived",
          description: "Create the session archived so it stays out of lists",
        },
        {
          name: "--thinking",
          description: "Show thinking blocks",
        },
        {
          name: "--auto",
          description:
            "Auto-approve permissions that are not explicitly denied",
        },
      ],
      args: {
        name: "message",
        description: "Message to send",
        isOptional: true,
        isVariadic: true,
      },
    },
    {
      name: "mini",
      description: "Start the minimal interactive interface",
      options: [
        ...serverConnectionOptions,
        {
          name: ["-c", "--continue"],
          description: "Continue the last session",
        },
        {
          name: ["-s", "--session"],
          description: "Session ID to continue or create",
          args: { name: "session-id" },
        },
        {
          name: "--fork",
          description: "Fork the session when continuing",
        },
        {
          name: "--replay",
          description: "Restore session history on resume and resize",
        },
        {
          name: "--no-replay",
          description: "Disable restoring session history on resume",
        },
        {
          name: "--replay-limit",
          description: "Limit replay to the newest N messages",
          args: { name: "count" },
        },
        {
          name: ["-m", "--model"],
          description: "Model to use (provider/model)",
          args: { name: "model" },
        },
        {
          name: "--agent",
          description: "Agent to use",
          args: { name: "agent" },
        },
        {
          name: ["-p", "--prompt"],
          description: "Prompt to use",
          args: { name: "prompt" },
        },
      ],
    },
    {
      name: "session",
      description: "Manage sessions",
      options: serverConnectionOptions,
      subcommands: [
        {
          name: "list",
          description: "List top-level sessions in the current project",
        },
        {
          name: "delete",
          description: "Delete a session and its child sessions",
          isDangerous: true,
          args: { name: "session-id" },
        },
        {
          name: "export",
          description: "Export session data as JSON",
          args: { name: "session-id", isOptional: true },
        },
        {
          name: "import",
          description: "Import session data from a JSON file or URL",
          args: { name: "source", template: "filepaths" },
        },
      ],
    },
    {
      name: "auth",
      description: "Manage integrations and credentials",
      options: serverConnectionOptions,
      subcommands: [
        { name: "list", description: "List integrations and credentials" },
        { name: "login", description: "Connect an integration" },
        { name: "logout", description: "Log out of a saved account" },
        {
          name: "export",
          description: "Print stored credentials as JSON",
        },
        {
          name: "import",
          description: "Import credentials exported by auth export",
        },
        {
          name: "switch",
          description: "Switch the active account for an integration",
        },
      ],
    },
    {
      name: "mcp",
      description: "Manage MCP (Model Context Protocol) servers",
      subcommands: [
        {
          name: "list",
          description: "List configured MCP servers and their status",
        },
        {
          name: "add",
          description: "Add an MCP server to your configuration",
        },
        {
          name: "auth",
          description: "Authenticate with an OAuth-capable remote MCP server",
        },
        {
          name: "logout",
          description: "Remove stored OAuth credentials for an MCP server",
        },
      ],
    },
    {
      name: "plugin",
      description: "Manage plugins",
      subcommands: [
        { name: "list", description: "List plugins" },
        {
          name: "add",
          description: "Install a plugin and add it to global configuration",
          args: { name: "plugin" },
        },
        { name: "check", description: "Check package plugins for updates" },
        { name: "update", description: "Update package plugins" },
        {
          name: "remove",
          description: "Remove a plugin from global configuration",
          isDangerous: true,
          args: { name: "plugin" },
        },
      ],
    },
    {
      name: "models",
      description: "List all available models",
      options: serverConnectionOptions,
    },
    {
      name: "stats",
      description: "Show shareable usage statistics",
      options: [
        ...serverConnectionOptions,
        {
          name: "--days",
          description: "Show the last N days (0 means today)",
          args: { name: "days" },
        },
        {
          name: "--year",
          description: "Show a calendar year",
          args: { name: "year" },
        },
        { name: "--all", description: "Show lifetime statistics" },
        {
          name: "--project",
          description: 'Filter by project ID, or "." for the current project',
          args: { name: "project" },
        },
        { name: "--models", description: "Show model usage" },
        { name: "--tools", description: "Show tool reliability" },
        { name: "--cost", description: "Show cost and token details" },
        { name: "--full", description: "Show every detailed section" },
        {
          name: "--limit",
          description: "Number of rows in detailed sections",
          args: { name: "limit" },
        },
        { name: "--json", description: "Output statistics as JSON" },
      ],
    },
    {
      name: "service",
      description: "Manage the background server",
      subcommands: [
        { name: "start", description: "Start the background server" },
        { name: "restart", description: "Restart the background server" },
        { name: "status", description: "Show background server status" },
        { name: "stop", description: "Stop the background server" },
        {
          name: "get",
          description: "Get service configuration",
          args: { name: "key", isOptional: true },
        },
        {
          name: "set",
          description: "Set service configuration",
          args: [{ name: "key" }, { name: "value" }],
        },
        {
          name: "unset",
          description: "Unset service configuration",
          args: { name: "key" },
        },
      ],
    },
    {
      name: "serve",
      description: "Start the v2 API and web server",
      options: [
        {
          name: "--hostname",
          description: "Hostname to bind to",
          args: { name: "hostname" },
        },
        {
          name: "--port",
          description: "Port to listen on",
          args: { name: "port" },
        },
        {
          name: "--cors",
          description: "Additional allowed CORS origin",
          isRepeatable: true,
          args: { name: "origin" },
        },
        { name: "--service", description: "Run in background service mode" },
        { name: "--stdio", description: "Communicate over stdio" },
      ],
    },
    {
      name: "acp",
      description: "Start an Agent Client Protocol server",
      options: [
        {
          name: "--login",
          description: "Run auth login instead of starting the server",
        },
      ],
    },
    {
      name: "api",
      description: "Make a request to the running server",
      options: [
        ...serverConnectionOptions,
        {
          name: ["-d", "--data"],
          description: "Request body",
          args: { name: "body" },
        },
        {
          name: ["-H", "--header"],
          description: "Request header in name:value form",
          isRepeatable: true,
          args: { name: "header" },
        },
        {
          name: "--param",
          description: "OpenAPI path or query parameter (key=value)",
          isRepeatable: true,
          args: { name: "key=value" },
        },
      ],
      args: {
        name: "operation",
        description: "OpenAPI operation ID or HTTP method and path",
        isVariadic: true,
      },
    },
    {
      name: "machine",
      description: "Manage remote machines",
      options: serverConnectionOptions,
      subcommands: [
        {
          name: "add",
          description: "Add a machine and print a one-time join string",
        },
        { name: "list", description: "List machines" },
        {
          name: "remove",
          description: "Remove a machine",
          isDangerous: true,
          args: { name: "machine" },
        },
        {
          name: "update",
          description: "Update a machine's worker",
          args: { name: "machine", isOptional: true },
        },
      ],
    },
    {
      name: "pair",
      description: "Print one-time links to connect a browser or app",
      options: [
        {
          name: "--url",
          description: "Use an external HTTP(S) server URL in pairing links",
          args: { name: "url" },
        },
        {
          name: "--remote",
          description:
            "Pair through the OpenTunnel remote address (exposes server to the internet)",
        },
        {
          name: ["-y", "--yes"],
          description: "Accept exposing the server when using --remote",
        },
      ],
    },
    {
      name: "reload",
      description: "Reload configuration",
      options: serverConnectionOptions,
    },
    {
      name: "debug",
      description: "Debugging and troubleshooting tools",
      subcommands: [
        { name: "agents", description: "List all agents" },
        { name: "config", description: "List configuration sources" },
        {
          name: "heap-dump",
          description: "Write a heap snapshot of the running server",
        },
        {
          name: "paths",
          description: "Show global paths (data, config, cache, state)",
        },
      ],
    },
    {
      name: ["upgrade", "update"],
      description: "Upgrade OpenCode to the latest or a specific version",
      options: [
        {
          name: ["-m", "--method"],
          description: "Installation method to use",
          args: {
            name: "method",
            suggestions: [
              "curl",
              "npm",
              "pnpm",
              "bun",
              "yarn",
              "vp",
              "brew",
              "winget",
            ],
          },
        },
      ],
      args: {
        name: "target",
        description: "Version to upgrade to",
        isOptional: true,
      },
    },
    {
      name: "uninstall",
      description:
        "Uninstall OpenCode, keeping session data, configuration, and state",
      isDangerous: true,
      options: [
        {
          name: "--dry-run",
          description: "Show what would be removed without removing",
        },
        {
          name: ["-f", "--force"],
          description: "Skip confirmation prompts",
        },
      ],
    },
  ],
};

export default completionSpec;
