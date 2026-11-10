#!/usr/bin/env python3
"""Create DevForge ICT's products, prices and payment links in Stripe from deploy/stripe-catalog.json.

    STRIPE_SECRET_KEY=sk_test_... python3 deploy/setup-stripe.py --dry-run
    STRIPE_SECRET_KEY=sk_test_... python3 deploy/setup-stripe.py

Use a TEST key first (sk_test_...), look at the links, then run it again with your live key.
It prints a block you can paste straight into Forge's "Payment link" info. Safe to re-run: products, prices and
links that already exist (found by their slug) are reused, nothing is changed or deleted.
A restricted key needs write access to Products, Prices and Payment Links.
"""
import base64
import getpass
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://api.stripe.com/v1"
CATALOG = Path(__file__).with_name("stripe-catalog.json")


def encode(value, prefix=""):
    """Stripe's form encoding: {'a': {'b': 1}, 'c': [x]} -> a[b]=1&c[0]=x."""
    pairs = []
    if isinstance(value, dict):
        for k, v in value.items():
            pairs += encode(v, f"{prefix}[{k}]" if prefix else str(k))
    elif isinstance(value, list):
        for i, v in enumerate(value):
            pairs += encode(v, f"{prefix}[{i}]")
    elif value is not None:
        pairs.append((prefix, str(value).lower() if isinstance(value, bool) else str(value)))
    return pairs


def call(key, method, path, data=None):
    body = urllib.parse.urlencode(encode(data)).encode() if data and method == "POST" else None
    url = API + path + (("?" + urllib.parse.urlencode(encode(data))) if data and method == "GET" else "")
    auth = base64.b64encode(f"{key}:".encode()).decode()
    req = urllib.request.Request(url, data=body, method=method, headers={"Authorization": f"Basic {auth}"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.load(resp)
    except urllib.error.HTTPError as err:
        raise SystemExit(f"Stripe said {err.code}: {err.read().decode()[:500]}") from None
    except urllib.error.URLError as err:
        raise SystemExit(f"Couldn't reach Stripe: {err.reason}") from None


def find_product(key, slug):
    found = call(key, "GET", "/products/search", {"query": f"metadata['slug']:'{slug}' AND active:'true'"})["data"]
    return found[0] if found else None


def find_price(key, lookup):
    found = call(key, "GET", "/prices", {"lookup_keys": [lookup], "active": True})["data"]
    return found[0] if found else None


def main() -> int:
    dry = "--dry-run" in sys.argv
    key = os.environ.get("STRIPE_SECRET_KEY") or getpass.getpass("Stripe secret key (sk_test_... or rk_...): ").strip()
    if not key.startswith(("sk_test_", "sk_live_", "rk_test_", "rk_live_")):
        raise SystemExit("That doesn't look like a Stripe secret or restricted key.")
    cat = json.loads(CATALOG.read_text())
    mode = "TEST" if "_test_" in key else "LIVE"
    print(f"Stripe mode: {mode}{'  (dry run, nothing will be created)' if dry else ''}\n")
    existing_links = {} if dry else {
        (l.get("metadata") or {}).get("slug"): l
        for l in call(key, "GET", "/payment_links", {"limit": 100, "active": True})["data"]}
    lines = []
    for item in cat["items"]:
        slug = item["slug"]
        cents = None if item["amount_usd"] is None else round(item["amount_usd"] * 100)
        what = f"${item['amount_usd']:,}" + (f"/{item['recurring']}" if item["recurring"] else "") if cents else "customer enters amount"
        if dry:
            print(f"would make: {item['product']} ({what})")
            continue
        product = find_product(key, slug) or call(key, "POST", "/products", {
            "name": item["product"], "description": item["description"], "metadata": {"slug": slug}})
        lookup = f"devforge-{slug}"
        price = find_price(key, lookup)
        if not price:
            body = {"product": product["id"], "currency": "usd", "lookup_key": lookup, "nickname": item["forge_label"]}
            if cents is None:
                body["custom_unit_amount"] = {"enabled": True}
            else:
                body["unit_amount"] = cents
            if item["recurring"]:
                body["recurring"] = {"interval": item["recurring"]}
            price = call(key, "POST", "/prices", body)
        link = existing_links.get(slug)
        if not link:
            line = {"price": price["id"], "quantity": 1}
            q = item.get("quantity")
            if q:
                line["adjustable_quantity"] = {"enabled": True, "minimum": 1, "maximum": q["max"]}
            link = call(key, "POST", "/payment_links", {
                "line_items": [line], "metadata": {"slug": slug},
                "after_completion": {"type": "redirect", "redirect": {"url": cat["success_url"]}}})
        print(f"{item['product']} ({what}): {link['url']}")
        lines.append(f"{item['forge_label']}: {link['url']}")
    if lines:
        print("\n----- Paste this into Forge's \"Payment link\" info -----")
        print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
