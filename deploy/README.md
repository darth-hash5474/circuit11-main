# The Circuit11 assistant ("Forge")

One Circuit11 AI assistant that lives on circuit11.com. It answers questions about the Circuit11 bots and about Circuit11 AI,
collects early-access requests and listing inquiries, and hands every serious visitor to us as a **ticket**. There are no
calls: we reply by email within one business day.

`agents.json` is its definition. Everything else is a few one-time steps:

1. **Create it, no Node needed:** `python3 deploy/setup-forge.py --dry-run`, then `python3 deploy/setup-forge.py`
   (it asks for your Circuit11 AI API token; make one with the `agents:write` permission). Or use the Node CLI below.

   **Create it with the Node CLI** (from the repo root, after `npm run build` in `packages/deskflyai`):

       cd packages/deskflyai && npm install && npm run build
       echo "$TOKEN" | node dist/src/cli/bin.js login --url https://ai.circuit11.com --token-stdin
       node dist/src/cli/bin.js agents apply -f ../../deploy/agents.json --dry-run
       node dist/src/cli/bin.js agents apply -f ../../deploy/agents.json

   (Or build it by hand in the Circuit11 AI workshop with the same parts. `apply` is safe to re-run: it updates the agent
   by name and never deletes anything.)

2. **Put it online** in Circuit11 AI ("Put it on my website") and allow **circuit11.com** (it covers www too). Copy the
   site key that starts with `pk_`.

3. **Show it on the site.** Paste the key into `DESKFLYAI_WIDGET_KEY` in `src/site.ts`, then push to `main` (the deploy workflow ships it).
   The key is public by design: it only answers the websites you allowed. Leave it empty and no bubble is shown.

4. **Add your links** (optional, but they turn visitors into customers): in the Circuit11 AI workshop open Forge's Info and add a
   *Booking page link* (Calendly, Google Calendar appointment page...) and a *Payment link* (Stripe payment link for a
   deposit). Then press "Update live version". Until a link exists the assistant says it will pass the request to us.

5. **Watch the tickets**: Circuit11 AI console > Tickets. Each custom request is `T-<number>` with the brief, the contact
   details and a 24-hour reply clock. You get an email for each new one and one reminder if it is still untouched
   after 24 hours. Move it through New > Contacted > Quoted > Won and add the deal value to see your pipeline.

When `src/data/faqs.ts` changes, update the matching text in `agents.json` so the assistant and the site agree.

## Stripe products and payment links

`stripe-catalog.json` lists what Circuit11 sells (the managed agent and a
"customer enters the amount" link). The old custom-website items were removed when the business moved to the esports AI bots store. `setup-stripe.py` creates them in Stripe and prints a block to paste into Forge's
*Payment link* info. Run it with a **test** key first:

    STRIPE_SECRET_KEY=sk_test_... python3 deploy/setup-stripe.py --dry-run
    STRIPE_SECRET_KEY=sk_test_... python3 deploy/setup-stripe.py

Self-serve Circuit11 AI plans ($29 to $79) are billed inside Circuit11 AI itself, so they are not in this catalog.

