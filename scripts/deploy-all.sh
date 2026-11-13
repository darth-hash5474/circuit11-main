#!/usr/bin/env bash
# Deploy all three Circuit11 apps with one command: devforgeict, deskflyai and the outreach tool.
#
#   npm run deploy:all                    # deploy all three, in order, checking each is healthy afterwards
#   npm run deploy:all -- --dry-run       # show what would happen, change nothing
#   npm run deploy:all -- --only deskflyai,devforge-outreach
#   npm run deploy:all -- --force         # deploy even if a repo has uncommitted changes
#
# Note: `fly deploy -a devforgeict` only ever deploys devforgeict (Fly builds one app per command), so this script runs
# one `fly deploy` per app. It deploys what is on disk in each repo, so by default it refuses to run if a repo has
# uncommitted changes or isn't on `main`, to stop you shipping half-finished work.
#
# Where the other two repos live on this computer can be set with DESKFLYAI_DIR and OUTREACH_DIR.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
order=(devforgeict deskflyai devforge-outreach)
declare -A DIR=(
  [devforgeict]="$here"
  [deskflyai]="${DESKFLYAI_DIR:-$HOME/devforge-sites/deskflyai}"
  [devforge-outreach]="${OUTREACH_DIR:-$HOME/devforge-outreach}"
)
declare -A HEALTH=(
  [devforgeict]="https://circuit11.com/healthz"
  [deskflyai]="https://ai.circuit11.com/health"
  [devforge-outreach]="https://outreach.circuit11.com/"
)
# The outreach tool sits behind a sign-in, so a 401 means "running, and refusing strangers" and counts as healthy.
declare -A OK=([devforgeict]="200" [deskflyai]="200" [devforge-outreach]="200 401")

dry=0; force=0; only=""
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) dry=1 ;;
    --force) force=1 ;;
    --only) only="${2:-}"; shift ;;
    --only=*) only="${1#--only=}" ;;
    -h|--help) sed -n '2,13p' "${BASH_SOURCE[0]}"; exit 0 ;;
    *) echo "Unknown option: $1 (try --help)" >&2; exit 2 ;;
  esac
  shift
done

FLY="$(command -v fly || command -v flyctl || true)"
if [ -z "$FLY" ] && [ "$dry" -eq 0 ]; then echo "flyctl isn't installed (https://fly.io/docs/flyctl/install/)." >&2; exit 1; fi

wanted() { [ -z "$only" ] && return 0; case ",$only," in *",$1,"*) return 0 ;; *) return 1 ;; esac; }
for a in ${only//,/ }; do
  case " ${order[*]} " in *" $a "*) ;; *) echo "Unknown app '$a'. Choose from: ${order[*]}" >&2; exit 2 ;; esac
done

# ---- safety checks before anything is deployed
problems=0
for app in "${order[@]}"; do
  wanted "$app" || continue
  d="${DIR[$app]}"
  if [ ! -f "$d/fly.toml" ]; then echo "x $app: no fly.toml in $d" >&2; problems=1; continue; fi
  branch="$(git -C "$d" branch --show-current 2>/dev/null || echo '?')"
  dirty="$(git -C "$d" status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
  [ "$branch" = "main" ] || { echo "x $app: on branch '$branch', not main" >&2; [ "$force" -eq 1 ] || problems=1; }
  [ "$dirty" = "0" ] || { echo "x $app: $dirty uncommitted change(s) in $d" >&2; [ "$force" -eq 1 ] || problems=1; }
done
if [ "$problems" -ne 0 ]; then echo "Fix the above (or use --force) and run again. Nothing was deployed." >&2; exit 1; fi

healthy() {  # app -> 0 when the live site answers with an expected status, retrying while it starts up
  local app=$1 code i
  for i in 1 2 3 4 5 6; do
    code="$(curl -s -o /dev/null -m 20 -w '%{http_code}' "${HEALTH[$app]}" || true)"
    case " ${OK[$app]} " in *" ${code:-000} "*) return 0 ;; esac
    sleep 10
  done
  return 1
}

# ---- deploy, one at a time, stopping at the first failure
declare -A RESULT
failed=0
for app in "${order[@]}"; do
  wanted "$app" || continue
  d="${DIR[$app]}"
  echo; echo "=== $app ($d)"
  if [ "$dry" -eq 1 ]; then echo "[dry run] cd $d && fly deploy -a $app   then check ${HEALTH[$app]}"; RESULT[$app]="dry run"; continue; fi
  if (cd "$d" && "$FLY" deploy -a "$app"); then
    if healthy "$app"; then RESULT[$app]="deployed, healthy"; else RESULT[$app]="deployed, NOT answering"; failed=1; fi
  else
    RESULT[$app]="deploy FAILED"; failed=1
  fi
  [ "$failed" -eq 0 ] || break
done

echo; echo "=== Summary"
for app in "${order[@]}"; do wanted "$app" && printf '%-20s %s\n' "$app" "${RESULT[$app]:-not run (stopped earlier)}"; done
exit "$failed"
