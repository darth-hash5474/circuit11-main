# Terraform support: status

**Not done: a native Terraform provider.** Nothing here was compiled or run against
Terraform (neither Terraform nor a Go module proxy was available when this was built).

**Works today (tested through the CLI): the JSON path.** `deskflyai agents apply -f agents.json`
is idempotent and has `--dry-run`, so it can be driven from Terraform as below.

## Interim: `terraform_data` + local-exec (UNTESTED with Terraform)

    resource "terraform_data" "agents" {
      triggers_replace = filesha256("${path.module}/agents.json")
      provisioner "local-exec" {
        command     = "deskflyai agents apply -f ${path.module}/agents.json"
        environment = { DESKFLYAI_TOKEN = var.deskflyai_token, DESKFLYAI_URL = var.deskflyai_url }
      }
    }
    variable "deskflyai_token" { type = string, sensitive = true }
    variable "deskflyai_url"   { type = string, default = "https://ai.circuit11.com" }

Caveats: no drift detection; removing the resource does not delete agents (apply never deletes).

## Provider design (for a future build)

Provider `deskflyai`: `url`, `token` (sensitive; or `DESKFLYAI_TOKEN`).

Resource `deskflyai_agent` -> `/api/v1/agents`: `name`, `base`, `personality`, `skills`, `knowledge[]`,
`guardrails`, `integrations`; computed `id`, `workspace_id`, `active`.
Create=POST /agents, Read=GET /agents/{id}, Update=PUT /agents/{id}, Delete=DELETE /agents/{id}.
Data source `deskflyai_agents` -> GET /agents. Token scopes: agents:read + agents:write.
