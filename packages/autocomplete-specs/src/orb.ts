// Covers OrbStack's `orb` shorthand CLI (runs shells/commands in Linux
// machines and proxies `orbctl` management subcommands).
import orbctlSpec from "./orbctl";

const orbctlSubcommands =
  typeof orbctlSpec === "object" && "subcommands" in orbctlSpec
    ? (orbctlSpec.subcommands ?? [])
    : [];

const completionSpec: Fig.Spec = {
  name: "orb",
  description: "Run Linux shells and commands or manage OrbStack machines",
  subcommands: orbctlSubcommands,
  options: [
    {
      name: ["-m", "--machine"],
      description: "Target Linux machine name",
      args: { name: "machine" },
    },
    {
      name: ["-u", "--user"],
      description: "Username inside the machine",
      args: { name: "user" },
    },
    {
      name: ["-w", "--workdir"],
      description: "Working directory inside the machine",
      args: { name: "dir" },
    },
    {
      name: ["-s", "--shell"],
      description: "Run the command through a login shell",
    },
    {
      name: ["-h", "--help"],
      description: "Show help information",
    },
  ],
  args: {
    name: "command",
    description: "Linux command to run inside the machine",
    isOptional: true,
    isVariadic: true,
  },
};

export default completionSpec;
