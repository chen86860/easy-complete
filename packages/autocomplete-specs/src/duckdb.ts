// Covers DuckDB CLI flags and output formats.
const completionSpec: Fig.Spec = {
  name: "duckdb",
  description: "In-process analytical SQL database CLI",
  parserDirectives: {
    flagsArePosixNoncompliant: true,
  },
  args: [
    {
      name: "database",
      description: "Database file path (omit or use :memory: for in-memory)",
      isOptional: true,
      template: "filepaths",
      suggestions: [{ name: ":memory:", description: "In-memory database" }],
    },
    {
      name: "sql",
      description: "SQL command to execute",
      isOptional: true,
    },
  ],
  options: [
    {
      name: "-c",
      description: "Run SQL command and exit",
      args: { name: "command" },
    },
    {
      name: "-cmd",
      description: "Run SQL command before reading stdin",
      isRepeatable: true,
      args: { name: "command" },
    },
    {
      name: "-f",
      description: "Read SQL commands from a file and exit",
      args: { name: "filename", template: "filepaths" },
    },
    {
      name: "-init",
      description:
        "Read initialization commands from file instead of ~/.duckdbrc",
      args: { name: "filename", template: "filepaths" },
    },
    {
      name: "-noinit",
      description: "Skip reading ~/.duckdbrc on startup",
    },
    {
      name: "-readonly",
      description: "Open the database in read-only mode",
    },
    {
      name: "-bail",
      description: "Stop after hitting an error",
    },
    {
      name: "-batch",
      description: "Force batch I/O",
    },
    {
      name: "-interactive",
      description: "Force interactive I/O",
    },
    {
      name: "-ui",
      description: "Start the local DuckDB web UI in the browser",
    },
    {
      name: "-unsigned",
      description: "Allow loading of unsigned extensions",
    },
    {
      name: "-safe",
      description:
        "Enable safe mode (restrict file access to current directory)",
    },
    {
      name: "-echo",
      description: "Print commands before execution",
    },
    {
      name: "-header",
      description: "Turn column headers on",
    },
    {
      name: "-noheader",
      description: "Turn column headers off",
    },
    {
      name: "-separator",
      description: "Set output column separator",
      args: { name: "sep" },
    },
    {
      name: "-newline",
      description: "Set output row separator",
      args: { name: "sep" },
    },
    {
      name: "-nullvalue",
      description: "Set text string for NULL values",
      args: { name: "text" },
    },
    {
      name: "-storage-version",
      description: "Set database storage compatibility version",
      args: { name: "version" },
    },
    {
      name: "-ascii",
      description: "Set output mode to ASCII",
    },
    {
      name: "-box",
      description: "Set output mode to box",
    },
    {
      name: "-column",
      description: "Set output mode to column",
    },
    {
      name: "-csv",
      description: "Set output mode to CSV",
    },
    {
      name: "-duckbox",
      description: "Set output mode to DuckBox (default)",
    },
    {
      name: "-html",
      description: "Set output mode to HTML table",
    },
    {
      name: "-insert",
      description: "Set output mode to SQL INSERT statements",
    },
    {
      name: "-json",
      description: "Set output mode to JSON array",
    },
    {
      name: "-jsonlines",
      description: "Set output mode to newline-delimited JSON",
    },
    {
      name: "-line",
      description: "Set output mode to one value per line",
    },
    {
      name: "-list",
      description: "Set output mode to delimited list",
    },
    {
      name: "-markdown",
      description: "Set output mode to Markdown table",
    },
    {
      name: "-quote",
      description: "Set output mode to SQL literal quoting",
    },
    {
      name: "-table",
      description: "Set output mode to ASCII table",
    },
    {
      name: "-trash",
      description: "Discard query output (useful for benchmarking)",
    },
    {
      name: ["-version", "--version"],
      description: "Show DuckDB version",
    },
    {
      name: ["-help", "--help"],
      description: "Show help message",
    },
  ],
};

export default completionSpec;
