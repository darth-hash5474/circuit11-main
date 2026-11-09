import type { ApplyEntry } from "./generated.js";

/** The declarative file is wrong in a way we can name. `path` points at the offending part. */
export class SpecError extends Error {
  readonly path: string;
  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.name = "SpecError";
    this.path = path;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Read an `agents.json` file:
 *
 *     { "version": 1, "agents": [ { "id": "optional", "workspace_id": 1, "build": { "name": "...", ... } } ] }
 *
 * A bare array of entries is accepted too. The deep validation (is that job real, is the knowledge too long)
 * happens on the server, so this only checks the shape and catches typos in the keys that matter.
 */
export function parseAgentsFile(text: string): ApplyEntry[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new SpecError("$", `not valid JSON (${(e as Error).message})`);
  }
  let entries: unknown;
  if (Array.isArray(data)) {
    entries = data;
  } else if (isObject(data)) {
    for (const key of Object.keys(data)) {
      if (key !== "version" && key !== "agents") throw new SpecError(`$.${key}`, 'unknown key (expected "version" and "agents")');
    }
    if (data.version !== undefined && data.version !== 1) throw new SpecError("$.version", "only version 1 is supported");
    entries = data.agents;
  } else {
    throw new SpecError("$", 'expected an object with an "agents" array');
  }
  if (!Array.isArray(entries)) throw new SpecError("$.agents", "expected an array");
  return entries.map((entry, i) => {
    const at = `$.agents[${i}]`;
    if (!isObject(entry)) throw new SpecError(at, "expected an object");
    for (const key of Object.keys(entry)) {
      if (!["id", "workspace_id", "build"].includes(key)) throw new SpecError(`${at}.${key}`, 'unknown key (expected "id", "workspace_id", "build")');
    }
    if (!isObject(entry.build)) throw new SpecError(`${at}.build`, "expected an object");
    if (entry.id !== undefined && typeof entry.id !== "string") throw new SpecError(`${at}.id`, "expected a string");
    if (entry.workspace_id !== undefined && !Number.isInteger(entry.workspace_id)) throw new SpecError(`${at}.workspace_id`, "expected a whole number");
    return entry as unknown as ApplyEntry;
  });
}
