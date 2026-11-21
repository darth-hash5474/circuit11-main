# Stripe setup

`stripe-catalog.json` lists what Circuit11 bills for: a "customer enters the amount" payment link (for projects) and the three website care plans. Keep the plan prices in step with `src/data/services.ts`.

`setup-stripe.py` creates them in Stripe and prints the payment links. Run it with a **test** key first:

    STRIPE_SECRET_KEY=sk_test_... python3 deploy/setup-stripe.py --dry-run
    STRIPE_SECRET_KEY=sk_test_... python3 deploy/setup-stripe.py

Then put the live payment links in `public/_redirects` (the `/payment` line). The webhook at `/api/stripe/webhook` records paid orders when `DATABASE_URL` is set.
