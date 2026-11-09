import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { VERSION } from "../src/cli/main.js";

const root = new URL("../../", import.meta.url);

test("the generated types are in sync with the OpenAPI snapshot", () => {
  const r = spawnSync(process.execPath, ["scripts/generate-types.mjs", "--check"], { cwd: root, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("the CLI version matches package.json", () => {
  assert.equal(JSON.parse(readFileSync(new URL("package.json", root), "utf8")).version, VERSION);
});

test("the package has no runtime dependencies", () => {
  const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
  assert.equal(pkg.dependencies, undefined);
});
