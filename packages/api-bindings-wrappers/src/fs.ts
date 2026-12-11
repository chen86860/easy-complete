import { fs as FileSystem } from "@easy-complete/api-bindings";

export const fread = (path: string): Promise<string> =>
  FileSystem.read(path).then((out) => out ?? "");

export const flist = (path: string): Promise<string[]> =>
  FileSystem.list(path).then((out) => out ?? []);
