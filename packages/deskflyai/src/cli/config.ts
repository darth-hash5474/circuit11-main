import { chmod, mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";

export interface Config {
  url: string;
  token: string;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

type Env = Record<string, string | undefined>;

/** `$XDG_CONFIG_HOME/deskflyai` if set to an absolute path, else `~/.config/deskflyai`. */
export function configDir(env: Env): string {
  const xdg = env.XDG_CONFIG_HOME;
  const base = xdg && isAbsolute(xdg) ? xdg : join(env.HOME || homedir(), ".config");
  return join(base, "deskflyai");
}

export const configPath = (env: Env): string => join(configDir(env), "config.json");

const posix = process.platform !== "win32";

/** Read the saved login. Null if there is none. Refuses a file other users can read: it holds a token. */
export async function loadConfig(env: Env): Promise<Config | null> {
  const path = configPath(env);
  let info;
  try {
    info = await stat(path);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw new ConfigError(`Cannot read ${path}: ${(e as Error).message}`);
  }
  if (posix && (info.mode & 0o077) !== 0) {
    throw new ConfigError(
      `${path} is readable by other users (mode ${(info.mode & 0o777).toString(8)}) but holds an API token. ` +
        `Run: chmod 600 ${path}`,
    );
  }
  try {
    const data = JSON.parse(await readFile(path, "utf8")) as Partial<Config>;
    if (typeof data.url === "string" && typeof data.token === "string") return { url: data.url, token: data.token };
  } catch {
    /* fall through */
  }
  throw new ConfigError(`${path} is damaged. Run \`deskflyai login\` again.`);
}

/** Save the login with directory mode 0700 and file mode 0600, written atomically. */
export async function saveConfig(env: Env, config: Config): Promise<string> {
  const dir = configDir(env);
  const path = configPath(env);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  if (posix) await chmod(dir, 0o700);
  const temp = `${path}.${process.pid}.tmp`;
  await rm(temp, { force: true });
  await writeFile(temp, JSON.stringify(config, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  if (posix) await chmod(temp, 0o600);
  await rename(temp, path);
  return path;
}

export async function deleteConfig(env: Env): Promise<boolean> {
  try {
    await rm(configPath(env));
    return true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw e;
  }
}
