# tools.circuit11.com: the receptionist and outreach tools

Both add-on tools are small Python apps that run as their own Fly apps and are reached through circuit11.com's server:

| Address | Runs on | Fly app |
|---|---|---|
| `https://tools.circuit11.com/receptionist` | the receptionist (chat widget plus a set-up page) | `deskflyai` (name is internal; it can't be renamed) |
| `https://tools.circuit11.com/outreach` | the outreach tool | `devforge-outreach` |

`server/tools.ts` forwards `/<tool>/...` to the tool over Fly's private network (`http://<app>.internal:8080`), removes the
prefix, and passes the Host header, cookies and redirects through. Each tool is told where it lives with `BASE_PATH`.
Settings (all optional): `TOOLS_HOST`, `RECEPTIONIST_URL`, `OUTREACH_URL`.

## Cutover, in this order
1. DNS: add `tools` (a CNAME or A/AAAA to the devforgeict Fly app), then `fly certs add tools.circuit11.com -a devforgeict`.
2. Remove `ai.circuit11.com` and `outreach.circuit11.com` only after step 5; until then they still point at the old apps.
3. Fly secrets (staged, applied on deploy):
   - `deskflyai`: `ANTHROPIC_API_KEY`, `RESEND_API_KEY` (already set), `FROM_EMAIL` (e.g. `contact@circuit11.com`), `SSO_SECRET` (the value of the old `DESKFLYAI_SSO_SECRET` is fine), `OPERATOR_EMAIL`. Unset the old DeskFlyAI secrets once it's live.
   - `devforge-outreach`: nothing new; `BASE_PATH` and `ALLOWED_HOSTS` come from `fly.toml`.
   - `devforgeict`: update `SSO_APPS` so the dashboard opens the new addresses:
     `"outreach": {"url": "https://tools.circuit11.com/outreach/sso", ...}` and add
     `"receptionist": {"url": "https://tools.circuit11.com/receptionist/sso", "secret": "<same as deskflyai SSO_SECRET>"}`.
4. Deploy all three together (the tools now listen on IPv6 `::` so `.internal` works).
5. Check: `/receptionist/` and `/outreach/` show the sign-in notice, sign-in from the dashboard works, the embed snippet
   (`<script src="https://tools.circuit11.com/receptionist/widget.js" data-key="...">`) loads on a test page and chats, and a
   left message arrives by email.

The old DeskFlyAI app is replaced entirely (accounts, billing, console, evals, API). Anyone embedding the old
`deskflyai.com/widget.js` will stop getting a chat box.
