# Circuit11 cutover checklist

Branch `rebrand-circuit11` exists in all three repos. Nothing is deployed until you merge. devforgeict auto-deploys on push to main.

## Names
| Before | After |
|---|---|
| DevForge ICT / devforgeict.com | Circuit11 / circuit11.com |
| DeskFlyAI / deskflyai.com | Circuit11 AI / ai.circuit11.com |
| outreach.devforgeict.com | outreach.circuit11.com |

Not renamed (internal): Fly app names, repo names, `DESKFLYAI_*` env vars, cookie names, the `packages/deskflyai` SDK identifiers.

## 1. Before merging
- [ ] Add circuit11.com to your DNS host. Records: apex and `www` -> devforgeict Fly app, `ai` -> deskflyai Fly app, `outreach` -> devforge-outreach Fly app (use the values `fly certs add` prints).
- [ ] `fly certs add circuit11.com www.circuit11.com -a devforgeict`
- [ ] `fly certs add ai.circuit11.com -a deskflyai`
- [ ] `fly certs add outreach.circuit11.com -a devforge-outreach`
- [ ] Keep deskflyai.com and devforgeict.com pointing at their Fly apps. They redirect; customers' embedded widgets still load from deskflyai.com.
- [ ] Verify circuit11.com in Resend (SPF + DKIM), and create mailboxes or forwards: hi@, contact@, login@, hello@, agent@.

## 2. Fly secrets (set, then deploy together)
- [ ] devforgeict: `SSO_APPS` (new URLs, same secrets).
- [ ] deskflyai: `DESKFLYAI_PUBLIC_URL=https://ai.circuit11.com`, `DESKFLYAI_STAFF_LOGIN_URL`, `DESKFLYAI_FROM_EMAIL`, `RESEND_FROM`.
- [ ] outreach: `ALLOWED_HOSTS`, `LOGIN_URL` (defaults are in fly.toml).
- [ ] Stripe: branding name and return/redirect URLs.

## 3. Deploy order
The SSO `iss` changed to `circuit11.com` on the issuer (devforgeict) and both verifiers (deskflyai, outreach). Deploy all three in one run (`fly deploy -a devforgeict` fans out) so logins do not break in between.
Redirects from the old human pages only turn on once `DESKFLYAI_PUBLIC_URL` is set on deskflyai.

## 4. After
- [ ] Update health URLs in the GitHub workflows and `scripts/deploy-all.sh` if any still show old hosts.
- [ ] Check: circuit11.com, ai.circuit11.com, outreach.circuit11.com load; devforgeict.com and deskflyai.com/ redirect; old deskflyai.com/widget still serves.
- [ ] New logo/mark (the wordmark is "Circuit<span>11</span>").
