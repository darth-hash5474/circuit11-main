# Workflows: testing and deploying circuit11.com

All of this runs on GitHub (the **Actions** tab of the devforgeict repo). The site is hosted on Render.

| File | What it does | When it runs |
|---|---|---|
| `ci.yml` | Type-check, build and test | Every pull request (and reused by the deploy) |
| `deploy.yml` | Tests, then triggers the Render deploy hook, then checks the live site | Every push to `main` (not docs-only changes), or by hand |
| `health.yml` | Checks `https://circuit11.com/healthz` and shows a status table; GitHub emails you if it is down | Every 4 hours, or by hand |

## One-time setup

Secrets can't be created from code, so do this in your browser. Never paste a token into chat or commit it.

1. In Render, open the service > **Settings > Deploy Hook** and copy the URL.
2. In GitHub, repo > Settings > Secrets and variables > Actions > New repository secret: name it `RENDER_DEPLOY_HOOK_URL`.
3. Optional, recommended: repo > Settings > Environments > `production` > Required reviewers > add yourself. Every deploy then waits for one approval click.

## Good to know

- Render keeps serving the old version until the new one is healthy, so a failed build never takes the site down.
- GitHub pauses scheduled workflows after 60 days with no activity in the repo; open the Actions tab and re-enable the health check if that happens.
- Third-party actions are pinned to full commits (the version is in a comment beside each). To upgrade one, look up the new release's commit and replace it.
