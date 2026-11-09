import type { Agent, ApplyResult, PlanItem, TokenInfo } from "../sdk/index.js";

/** `2026-11-09 20:00 UTC`, always UTC so output is the same on every machine. */
export function when(epochSeconds: number | null | undefined): string {
  if (epochSeconds === null || epochSeconds === undefined) return "never";
  return new Date(epochSeconds * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC";
}

export function table(headers: string[], rows: string[][]): string {
  const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
  const line = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i])).join("  ").trimEnd();
  return [line(headers), ...rows.map(line)].join("\n");
}

export function agentsTable(agents: Agent[]): string {
  if (!agents.length) return "No agents.";
  return table(
    ["ID", "NAME", "WORKSPACE", "BASE", "STATE", "UPDATED"],
    agents.map((a) => [a.id, a.name || "(unnamed)", String(a.workspace_id), a.build.base ?? "-", a.active ? "live" : "draft", when(a.updated_at)]),
  );
}

export function agentDetail(a: Agent): string {
  return [
    `ID:         ${a.id}`,
    `Name:       ${a.name || "(unnamed)"}`,
    `Workspace:  ${a.workspace_id}`,
    `State:      ${a.active ? "live" : "draft"} (billing: ${a.billing_status})`,
    `Created:    ${when(a.created_at)}`,
    `Updated:    ${when(a.updated_at)}`,
    "Build:",
    JSON.stringify(a.build, null, 2).replace(/^/gm, "  "),
  ].join("\n");
}

export function tokenDetail(t: TokenInfo, url: string): string {
  return [
    `Token:     ${t.name} (${t.id})`,
    `Scopes:    ${t.scopes.join(", ")}`,
    `Expires:   ${when(t.expires_at)}`,
    `Operator:  ${t.operator_access ? "all-workspaces access granted" : "own workspace only"}`,
    `Billing:   ${t.billing_exempt ? "exempt from message credits" : "charged normally"}`,
    `Server:    ${url}`,
  ].join("\n");
}

const MARK: Record<PlanItem["action"], [string, string]> = {
  create: ["+", "create"],
  update: ["~", "update"],
  noop: ["=", "unchanged"],
  invalid: ["!", "invalid"],
  conflict: ["!", "conflict"],
  error: ["!", "failed"],
};
const SUMMARY_ORDER: [string, string][] = [
  ["create", "to create"], ["update", "to update"], ["noop", "unchanged"],
  ["invalid", "invalid"], ["conflict", "conflicting"], ["error", "failed"],
];

export function summaryText(summary: Record<string, number>): string {
  const parts = SUMMARY_ORDER.filter(([k]) => summary[k]).map(([k, label]) => `${summary[k]} ${label}`);
  return parts.length ? parts.join(", ") : "no agents";
}

export function planText(r: ApplyResult): string {
  const lines = r.items.map((i) => {
    const [mark, label] = MARK[i.action];
    const changes = i.changes ?? [];
    const detail = i.action === "update" && changes.length ? ` (${changes.join(", ")})`
      : i.message ? `: ${i.message}` : "";
    return `  ${mark} ${label.padEnd(9)} ${i.name || "(unnamed)"}${detail}`;
  });
  const failed = r.items.some((i) => i.action === "invalid" || i.action === "conflict");
  const head = r.dry_run ? `Plan: ${summaryText(r.summary)}. Nothing was changed.`
    : failed ? `Nothing was changed: ${summaryText(r.summary)}. Fix the problems marked ! and try again.`
    : r.ok ? `Applied: ${summaryText(r.summary)}.`
    : `Applied with errors: ${summaryText(r.summary)}.`;
  return [...lines, head].join("\n");
}
