#!/usr/bin/env python3
"""Create or update the Forge assistant without Node: one request to the Circuit11 AI API.

    python3 deploy/setup-forge.py --dry-run     # show what it would do, change nothing
    python3 deploy/setup-forge.py               # create or update Forge

The token comes from the DESKFLYAI_TOKEN environment variable (or a prompt), never from the command line.
Make one in Circuit11 AI with the "agents:write" permission. Safe to re-run: it updates the agent by name and deletes nothing.
"""
import getpass
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

URL = os.environ.get("DESKFLYAI_URL", "https://ai.circuit11.com").rstrip("/")
FILE = Path(__file__).with_name("agents.json")


def main() -> int:
    dry = "--dry-run" in sys.argv
    token = os.environ.get("DESKFLYAI_TOKEN") or getpass.getpass("Circuit11 AI API token (cmt_...): ").strip()
    spec = json.loads(FILE.read_text())
    body = json.dumps({"agents": spec["agents"], "dry_run": dry}).encode()
    req = urllib.request.Request(f"{URL}/api/v1/agents/apply", data=body, method="POST",
                                 headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            print(json.dumps(json.load(resp), indent=2))
    except urllib.error.HTTPError as err:
        print(f"{err.code}: {err.read().decode()[:600]}", file=sys.stderr)
        return 1
    except urllib.error.URLError as err:
        print(f"Couldn't reach {URL}: {err.reason}", file=sys.stderr)
        return 1
    print("\nDry run only. Nothing changed." if dry else "\nForge is created or up to date. Next: put it online and allow circuit11.com.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
