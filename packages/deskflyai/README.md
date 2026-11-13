# @devforge/deskflyai

TypeScript SDK and `deskflyai` CLI for the DeskFlyAI `/api/v1` REST API.
Zero runtime dependencies (Node 22+). Types are generated from the DeskFlyAI
OpenAPI spec (`openapi/deskflyai-v1.json`); `npm test` fails if they drift.

## Quick start

    npm install && npm run build
    # In DeskFlyAI: unlock the operator console with your authenticator code,
    # then create a token (Operator console > API tokens). It is shown once.
    echo "$TOKEN" | node dist/src/cli/bin.js login --url https://ai.circuit11.com --token-stdin
    node dist/src/cli/bin.js whoami
    node dist/src/cli/bin.js agents list [--json]
    node dist/src/cli/bin.js agents get <id>
    node dist/src/cli/bin.js agents apply -f agents.json --dry-run
    node dist/src/cli/bin.js agents apply -f agents.json
    node dist/src/cli/bin.js agents delete <id> --yes

`DESKFLYAI_TOKEN` and `DESKFLYAI_URL` override the saved config (useful in CI).
Config lives in `$XDG_CONFIG_HOME/deskflyai/config.json` (default `~/.config/deskflyai/`),
directory 0700, file 0600. A config readable by others is refused.
Plain `http://` is refused except for localhost.

## agents.json

    { "version": 1, "agents": [
      { "build": { "name": "Front Desk", "base": "scheduler", "personality": "friendly",
                   "skills": ["bookings", "answer_questions"],
                   "knowledge": [{ "type": "faq", "label": "Hours", "text": "Open 9-6." }] } } ] }

Agents are matched by `id` if given, otherwise by exact name within one workspace.
`apply` is idempotent (a second run reports everything unchanged), validates the whole
file first (any invalid entry means nothing is written), and **never deletes**: removing
an agent from the file does not remove it from DeskFlyAI. `active` is read-only.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | ok |
| 1 | error / config problem |
| 2 | usage error |
| 3 | not logged in, bad/expired/revoked token |
| 4 | forbidden (token lacks the scope) |
| 5 | not found |
| 6 | invalid file or rejected plan |
| 7 | network, rate limit or server error |
| 10 | changes pending (`apply --dry-run --detailed-exitcode`) |

## Scopes

`agents:read` (list/get/dry-run), `agents:write` (apply/delete), `runs:execute`.
Operator-level scopes (`operator:access`, `billing:exempt`) are never implied by the
others and can only be minted while the operator console is MFA-unlocked.

## Terraform

See `terraform/README.md`. No native provider exists yet.
