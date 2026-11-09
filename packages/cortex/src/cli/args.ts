export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

export interface Parsed {
  positionals: string[];
  flags: Record<string, string | boolean>;
}

const VALUE_FLAGS = new Set(["url", "file", "token"]);
const BOOL_FLAGS = new Set(["json", "dry-run", "yes", "help", "version", "token-stdin", "detailed-exitcode"]);
const SHORT: Record<string, string> = { f: "file", y: "yes", h: "help" };

/** A small argument parser: `--flag`, `--flag value`, `--flag=value`, `-f value`, and `--` to end the flags. */
export function parseArgs(argv: string[]): Parsed {
  const positionals: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--") {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (arg === "-" || !arg.startsWith("-")) {
      positionals.push(arg);
      continue;
    }
    let name: string;
    let inline: string | undefined;
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      name = eq === -1 ? arg.slice(2) : arg.slice(2, eq);
      inline = eq === -1 ? undefined : arg.slice(eq + 1);
    } else {
      name = SHORT[arg.slice(1)] ?? "";
      if (!name || arg.length !== 2) throw new UsageError(`Unknown option: ${arg}`);
    }
    if (VALUE_FLAGS.has(name)) {
      const value = inline ?? argv[++i];
      if (value === undefined || (inline === undefined && value.startsWith("-") && value !== "-")) {
        throw new UsageError(`Option --${name} needs a value.`);
      }
      flags[name] = value;
    } else if (BOOL_FLAGS.has(name)) {
      if (inline !== undefined) throw new UsageError(`Option --${name} doesn't take a value.`);
      flags[name] = true;
    } else {
      throw new UsageError(`Unknown option: ${arg}`);
    }
  }
  return { positionals, flags };
}
