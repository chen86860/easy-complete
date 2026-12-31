// Vercel Labs tui 0.5.3 accepts the same examples as commands, arguments and templates.
const examples = Object.entries({
  earth: "View a rotating Earth with requests between cities",
  fireworks: "Watch fireworks over a bay",
  fluid: "Stir colored ink with the pointer",
  globe: "View a globe drawn with braille dots",
  image: "Render the Mandelbrot set",
  ink: "Simulate ink spreading on paper",
  koi: "Click to feed the fish",
  radar: "Watch a simulated storm on a radar display",
  shader: "Render animated shaders",
  dashboard: "View a live dashboard",
  graph: "Explore a package dependency graph",
  regions: "Watch a deployment reach six regions",
  ridgeline: "View latency distributions over time",
  rollout: "Watch a rolling deployment across nine nodes",
  trace: "Zoom and pan through a request trace",
  chat: "Try a growing input with a Markdown transcript",
  desktop: "Drag overlapping windows",
  disk: "Explore disk usage in the current directory",
  finder: "Search files and commands",
  hello: "Try a message input and scrolling log",
  logs: "Filter a stream of log entries",
  million: "Search a million lines of logs",
  table: "Select a row and copy a value",
  components: "Try lists, tabs, inputs, tables and dialogs",
  glide: "Explore animated transitions",
  layout: "Explore how the screen splits into regions",
  markdown: "Watch Markdown render as it streams in",
  motion: "Try animations, charts and held keys",
  picker: "Filter and select items in a tabbed list",
  rendering: "Highlight the cells that change on each frame",
  deploy: "Try an interactive deployment prompt",
  prompt: "Try text, selection and confirmation prompts",
  prompts: "Explore prompts, spinners and progress bars",
  events: "Inspect keyboard, paste and mouse events",
  keys: "Inspect key presses and typed input",
  unicode: "Explore character widths and grapheme clusters",
  agent: "Explore a list exposed over MCP",
  "agent-chat": "Watch a coding agent chat with tool calls",
  assistant: "Try a chat with a streaming answer",
  driven: "Watch an agent operate a file picker",
  ember: "Play a pixel art cave shooter",
  maze: "Explore a first-person maze",
  runner: "Dodge obstacles in a server aisle",
  shooter: "Play a first-person shooter",
}).map(([name, description]) => ({ name, description }));

const help: Fig.Option = { name: ["-h", "--help"], description: "Show help" };
const entry: Fig.Arg = {
  name: "entry",
  description: "Entry file (defaults to app.ts)",
  template: "filepaths",
  isOptional: true,
};
const json: Fig.Option = {
  name: "--json",
  description: "Print diagnostics as JSON",
};
const strict: Fig.Option = {
  name: "--strict",
  description: "Fail on performance and static rule findings",
};
const define: Fig.Option = {
  name: "--define",
  description: "Set a compile-time value",
  args: { name: "key=value" },
  isRepeatable: true,
};
const nativeOptions: Fig.Option[] = [
  { name: "--release", description: "Optimize and strip symbols" },
  { name: "--dev", description: "Skip optimization for faster builds" },
  { name: "--speed", description: "Optimize for execution speed" },
  { name: "--static", description: "Link the C library statically on Linux" },
  strict,
  define,
  help,
];

const completionSpec: Fig.Spec = {
  name: "tui",
  description: "Build terminal apps in TypeScript with Vercel Labs tui",
  options: [
    help,
    { name: ["-v", "--version"], description: "Show the version" },
  ],
  subcommands: [
    {
      name: "examples",
      description: "List examples or run one by name",
      args: { name: "example", suggestions: examples, isOptional: true },
      options: [help],
    },
    {
      name: "init",
      description: "Create a project",
      args: { name: "directory", template: "folders", isOptional: true },
      options: [
        {
          name: "--example",
          description: "Start from an example",
          args: { name: "example", suggestions: examples },
        },
        help,
      ],
    },
    {
      name: "doctor",
      description: "Check the toolchain, project and terminal",
      options: [json, help],
    },
    {
      name: "check",
      description: "Check types and native compilation",
      args: entry,
      options: [
        strict,
        json,
        {
          name: "--explain-dynamic",
          description: "Explain dynamic values, optionally filtered by name",
          requiresSeparator: true,
          args: { name: "name", isOptional: true },
        },
        define,
        { name: "--no-tsc", description: "Skip the separate TypeScript check" },
        help,
      ],
    },
    {
      name: "build",
      description: "Compile a native executable",
      args: entry,
      options: [
        {
          name: ["-o", "--out"],
          description: "Set the output path",
          args: { name: "path", template: "filepaths" },
        },
        {
          name: "--size",
          description: "Optimize for size (currently uses release mode)",
        },
        { name: "--no-strip", description: "Keep debug symbols" },
        {
          name: "--target",
          description: "Cross-compile for a target triple",
          args: { name: "triple" },
        },
        json,
        ...nativeOptions,
      ],
    },
    {
      name: "run",
      description: "Build and run the app, passing arguments after --",
      args: entry,
      options: nativeOptions,
    },
    ...examples.map((example) => ({ ...example, priority: 40 })),
  ],
};

export default completionSpec;
