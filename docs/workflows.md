# Workflows: testing and deploying the three Circuit11 apps

One home for keeping track of devforgeict, deskflyai and the outreach tool. All of this runs on GitHub (the **Actions**
tab of each repo) and on Fly.

## What exists

| Where | File | What it does | When it runs |
|---|---|---|---|
| devforgeict | `ci.yml` | Type-check, build and test | Every pull request (and reused by the deploy) |
| devforgeict | `deploy.yml` | Tests, then triggers the Render deploy hook, then checks the live site | Every push to `main` (not docs-only changes), or by hand |
| devforgeict | `deploy-all.yml` | **Deploys all three apps**, waits, and reports each result | By hand: Actions > Deploy all > Run workflow |
| devforgeict | `health.yml` | Checks all three live sites and shows a status table; GitHub emails you if one is down | Every 4 hours, or by hand |
| deskflyai, devforge-outreach | `ci.yml` | Run the tests | Every pull request |
| deskflyai, devforge-outreach | `deploy.yml` | Tests, then `fly deploy` | By hand only (or from Deploy all) |

Only devforgeict deploys automatically. The other two deploy only when you (or Deploy all) tell them to, because they
have a lot more moving parts and you may not want every push live.

## Deploying all three

- **From GitHub:** devforgeict repo > Actions > *Deploy all* > Run workflow. Choose `all`, or one app.
- **From your computer:** `npm run deploy:all` in the devforgeict folder. It deploys the three apps in order, checks each
  is answering, and stops at the first failure. `npm run deploy:all -- --dry-run` shows what it would do. It refuses to run
  if a repo has uncommitted changes or isn't on `main` (override with `--force`). The other two repos are expected at
  `~/devforge-sites/deskflyai` and `~/devforge-outreach`; change that with `DESKFLYAI_DIR` and `OUTREACH_DIR`.
- A single `fly deploy -a devforgeict` only deploys devforgeict: Fly builds one app per command. The two options above are
  how to deploy everything at once.

## One-time setup (secrets)

Secrets can't be created from code, so do these in your browser and terminal. Never paste a token into chat or commit it.

1. **Fly deploy tokens.** For each app, run `fly tokens create deploy -a <app>` and save the output as a GitHub secret
   named `FLY_API_TOKEN` in that app's repo (repo > Settings > Secrets and variables > Actions > New repository secret):
   - repo `devforgeict`: token from `fly tokens create deploy -a devforgeict`
   - repo `deskflyai`: token from `fly tokens create deploy -a deskflyai`
   - repo `devforge-outreach`: token from `fly tokens create deploy -a devforge-outreach`
2. **`CROSS_REPO_TOKEN`** (only for the Deploy all button to reach the other two repos). GitHub > Settings > Developer
   settings > Fine-grained personal access tokens > Generate new token. Resource owner: you. Repository access: *Only
   select repositories*, then `deskflyai` and `devforge-outreach`. Permissions: **Actions: Read and write** (Metadata:
   Read is added automatically). Give it an expiry you will remember, then save it as a secret named `CROSS_REPO_TOKEN`
   in the **devforgeict** repo.
3. **Optional, recommended:** repo > Settings > Environments > `production` > Required reviewers > add yourself. Every
   deploy then waits for one approval click before it touches the live site.

## Good to know

- **Site on Render:** create a repository secret `RENDER_DEPLOY_HOOK_URL` in the devforgeict repo (see README > Deployment). Do not merge the Render workflow to `main` before the Render service exists and DNS points at it: until then the health check would pass against the old Fly site.
- The first push of these workflows will run `deploy.yml` on devforgeict. Until the secret exists it will fail at the
  deploy step (harmless: nothing is deployed), and its tests also have to pass. Add the secret first to avoid a red run.
- The health check emails the person who last edited its schedule when it fails. GitHub also pauses scheduled workflows
  after 60 days with no activity in the repo; open the Actions tab and re-enable it if that happens.
- The outreach tool is behind a sign-in, so the health check treats `401` as healthy: it is running and refusing strangers.
- Third-party actions are pinned to full commits (the version is in a comment beside each). To upgrade one, look up the
  new release's commit and replace it.
