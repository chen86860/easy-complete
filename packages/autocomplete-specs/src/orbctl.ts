// Covers OrbStack's `orbctl` CLI.
// Intentionally avoids live `orbctl` generators because invoking `orbctl` on
// macOS automatically launches OrbStack in the background.

const distroSuggestions: Fig.Suggestion[] = [
  { name: "ubuntu", description: "Ubuntu Linux" },
  { name: "debian", description: "Debian Linux" },
  { name: "alpine", description: "Alpine Linux" },
  { name: "arch", description: "Arch Linux" },
  { name: "fedora", description: "Fedora Linux" },
  { name: "nixos", description: "NixOS" },
  { name: "opensuse", description: "openSUSE" },
  { name: "alma", description: "AlmaLinux" },
  { name: "centos", description: "CentOS Stream" },
  { name: "kali", description: "Kali Linux" },
  { name: "rocky", description: "Rocky Linux" },
  { name: "void", description: "Void Linux" },
  { name: "gentoo", description: "Gentoo Linux" },
];

const archSuggestions = ["arm64", "amd64"];

const configKeySuggestions: Fig.Suggestion[] = [
  { name: "cpu", description: "Maximum number of CPU cores" },
  { name: "memory_mib", description: "Maximum memory in MiB" },
  { name: "network.https", description: "Enable HTTPS for local domains" },
  {
    name: "network.proxy",
    description: "Proxy setting (auto, none, or proxy URL)",
  },
  { name: "rosetta", description: "Enable Rosetta for x86_64 emulation" },
  {
    name: "setup.use_admin",
    description: "Allow using admin privileges during setup",
  },
  {
    name: "app.start_at_login",
    description: "Start OrbStack automatically at login",
  },
];

const machineTargetOption: Fig.Option = {
  name: ["-m", "--machine"],
  description: "Target Linux machine name",
  args: { name: "machine" },
};

const userOption: Fig.Option = {
  name: ["-u", "--user"],
  description: "Username inside the machine",
  args: { name: "user" },
};

const completionSpec: Fig.Spec = {
  name: "orbctl",
  description:
    "Manage OrbStack Linux machines, Docker, Kubernetes, and settings",
  subcommands: [
    {
      name: "create",
      description: "Create a new Linux machine",
      options: [
        {
          name: ["-a", "--arch"],
          description: "CPU architecture for the machine",
          args: {
            name: "arch",
            suggestions: archSuggestions,
          },
        },
        {
          name: ["-c", "--cloud-init"],
          description: "Path to a cloud-init user-data file",
          args: {
            name: "file",
            template: "filepaths",
          },
        },
        {
          name: "--set-password",
          description: "Prompt to set a password for the default user",
        },
        userOption,
      ],
      args: [
        {
          name: "distro",
          description: "Distribution name (optionally with :version)",
          suggestions: distroSuggestions,
        },
        {
          name: "name",
          description: "Machine name",
          isOptional: true,
        },
      ],
    },
    {
      name: "start",
      description: "Start OrbStack or a specific Linux machine",
      args: {
        name: "machine",
        description: "Machine name (omit to start OrbStack)",
        isOptional: true,
      },
    },
    {
      name: "stop",
      description: "Stop OrbStack or a specific Linux machine",
      options: [
        {
          name: ["-f", "--force"],
          description: "Force stop without graceful shutdown",
        },
      ],
      args: {
        name: "machine",
        description: "Machine name (omit to stop OrbStack)",
        isOptional: true,
      },
    },
    {
      name: "restart",
      description: "Restart OrbStack, Docker, Kubernetes, or a Linux machine",
      args: {
        name: "target",
        isOptional: true,
        suggestions: [
          { name: "docker", description: "Restart Docker Engine" },
          { name: "k8s", description: "Restart Kubernetes" },
        ],
      },
    },
    {
      name: "delete",
      description: "Delete a Linux machine and its data",
      isDangerous: true,
      options: [
        {
          name: ["-f", "--force"],
          description: "Delete without confirmation",
        },
      ],
      args: {
        name: "machine",
        description: "Machine name",
      },
    },
    {
      name: ["list", "ls"],
      description: "List Linux machines",
      options: [
        {
          name: ["-f", "--format"],
          description: "Output format",
          args: {
            name: "format",
            suggestions: ["table", "json"],
          },
        },
        {
          name: ["-q", "--quiet"],
          description: "Only print machine names",
        },
      ],
    },
    {
      name: "info",
      description: "Show detailed information about a Linux machine",
      options: [
        {
          name: ["-f", "--format"],
          description: "Output format",
          args: {
            name: "format",
            suggestions: ["text", "json"],
          },
        },
      ],
      args: {
        name: "machine",
        isOptional: true,
      },
    },
    {
      name: "status",
      description: "Show whether OrbStack is running",
    },
    {
      name: "default",
      description: "Get or set the default Linux machine",
      args: {
        name: "machine",
        description: "Machine name to set as default",
        isOptional: true,
      },
    },
    {
      name: "shell",
      description: "Open an interactive shell in a Linux machine",
      options: [
        userOption,
        {
          name: ["-w", "--workdir"],
          description: "Working directory inside the machine",
          args: { name: "dir" },
        },
      ],
      args: {
        name: "machine",
        isOptional: true,
      },
    },
    {
      name: "run",
      description: "Run a command inside a Linux machine",
      options: [
        machineTargetOption,
        userOption,
        {
          name: ["-w", "--workdir"],
          description: "Working directory inside the machine",
          args: { name: "dir" },
        },
        {
          name: ["-s", "--shell"],
          description: "Run the command through a login shell",
        },
      ],
      args: {
        name: "command",
        isVariadic: true,
        isCommand: true,
      },
    },
    {
      name: "ssh",
      description: "Connect to a Linux machine over SSH",
      args: {
        name: "machine",
        isOptional: true,
      },
    },
    {
      name: "push",
      description: "Copy files from macOS into a Linux machine",
      options: [machineTargetOption, userOption],
      args: [
        {
          name: "source",
          description: "Local macOS file or directory",
          template: ["filepaths", "folders"],
        },
        {
          name: "destination",
          description: "Destination path inside the Linux machine",
          isOptional: true,
        },
      ],
    },
    {
      name: "pull",
      description: "Copy files from a Linux machine to macOS",
      options: [machineTargetOption, userOption],
      args: [
        {
          name: "source",
          description: "Source path inside the Linux machine",
        },
        {
          name: "destination",
          description: "Local macOS destination path",
          isOptional: true,
          template: ["filepaths", "folders"],
        },
      ],
    },
    {
      name: "rename",
      description: "Rename a Linux machine",
      args: [
        { name: "old-name", description: "Current machine name" },
        { name: "new-name", description: "New machine name" },
      ],
    },
    {
      name: "clone",
      description: "Clone an existing Linux machine",
      args: [
        { name: "source", description: "Source machine name" },
        { name: "destination", description: "New machine name" },
      ],
    },
    {
      name: "export",
      description: "Export a Linux machine to a tar archive",
      args: [
        { name: "machine", description: "Machine name" },
        {
          name: "file",
          description: "Output archive path",
          template: "filepaths",
        },
      ],
    },
    {
      name: "import",
      description: "Import a Linux machine from a tar archive",
      options: [
        {
          name: ["-a", "--arch"],
          description: "CPU architecture",
          args: { name: "arch", suggestions: archSuggestions },
        },
      ],
      args: [
        { name: "name", description: "New machine name" },
        {
          name: "file",
          description: "Input archive path",
          template: "filepaths",
        },
      ],
    },
    {
      name: "config",
      description: "View or change OrbStack settings",
      subcommands: [
        {
          name: "get",
          description: "Get a configuration value",
          args: { name: "key", suggestions: configKeySuggestions },
        },
        {
          name: "set",
          description: "Set a configuration value",
          args: [
            { name: "key", suggestions: configKeySuggestions },
            { name: "value" },
          ],
        },
        {
          name: "show",
          description: "Show all current configuration values",
        },
        {
          name: "docker",
          description: "Configure Docker daemon settings",
        },
      ],
    },
    {
      name: "logs",
      description: "Show OrbStack or Linux machine logs",
      options: [
        {
          name: "--all",
          description: "Include all system logs",
        },
      ],
      args: {
        name: "machine",
        isOptional: true,
      },
    },
    {
      name: "report",
      description: "Create a diagnostic bundle for bug reports",
    },
    {
      name: "migrate",
      description: "Migrate Docker data from Docker Desktop",
      args: {
        name: "source",
        isOptional: true,
        suggestions: ["docker-desktop"],
      },
    },
    {
      name: "update",
      description: "Check for and install OrbStack updates",
    },
    {
      name: "version",
      description: "Print OrbStack version information",
    },
  ],
  options: [
    {
      name: ["-h", "--help"],
      description: "Show help information",
      isPersistent: true,
    },
  ],
};

export default completionSpec;
