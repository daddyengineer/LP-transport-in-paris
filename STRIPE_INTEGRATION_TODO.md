# Stripe Checkout setup

Hosted Checkout is already wired. The quote route creates one Checkout Session per priced quote and sends the visitor to `https://checkout.stripe.com/`. This file is the remaining setup list.

## Values to Replace

No sample placeholders are left in the Checkout Session call.

`mode`, `success_url`, `cancel_url`, and `line_items` were already real values, so they were kept:

| Field | Current value | What it does |
| --- | --- | --- |
| mode | `payment` | One-time transfer charge. Leave this. Recurring billing is not used. |
| success_url | `https://<allowed host>/quote/success?session_id={CHECKOUT_SESSION_ID}` | Allowed hosts are `www.transportinparis.com`, `transportinparis.com`, and `transport-in-paris-production.vercel.app`. The `{CHECKOUT_SESSION_ID}` token stays. |
| cancel_url | `https://<allowed host>/#quote` | Returns the visitor to the quote form. Same host allowlist. |
| line_items | Dynamic `price_data` in USD | The amount is the quoted transfer price, not a Dashboard Price ID. Do not replace this with `price_...`. |

## Configured Parameters

These Checkout Studio values are set on the session create call in [lib/stripe.ts](lib/stripe.ts).

| Parameter | Value |
| --- | --- |
| ui_mode | `hosted_page` |
| billing_address_collection | `auto` |
| phone_number_collection | `{ enabled: true }` |
| automatic_tax | `{ enabled: false }` |
| allow_promotion_codes | `false` |
| submit_type | `auto` |
| integration_identifier | `hosted_web_0002` |
| origin_context | `web` |

`payment_method_collection` was configured as `always` in Checkout Studio. It is not sent. That parameter is only for `mode: subscription`, and this checkout is a one-time `payment`.

`package.json` and `package-lock.json` do not depend on the Stripe SDK, so there is no SDK version 21.0.0 or newer. `ui_mode` is `hosted_page` because Stripe rejected `hosted`. No `apiVersion` and no `Stripe-Version` header are set. The call is a form POST to `https://api.stripe.com/v1/checkout/sessions`. There are no SDK types that could reject `integration_identifier` or `origin_context`; both are sent as written.

## Preserved application fields

These are not Checkout Studio settings. They stay because the booking flow uses them. Nothing in this list was removed.

| Parameter | Why it stays |
| --- | --- |
| `metadata[quote_id]` | The success page reads this and marks that quote paid. |
| `client_reference_id` | Same quote id. Not a Checkout Studio setting, so it was kept rather than dropped. |
| `customer_email` | Prefills the email the visitor already entered. |
| `line_items[0][price_data]` | The quoted USD amount from the quote. Currency stays `usd`. |

## Setup and next steps

The server reads `STRIPE_SECRET_KEY` for Checkout. `POST /api/stripe/webhook` reads `STRIPE_WEBHOOK_SECRET` and checks the `Stripe-Signature` header. Do not put either value in a file or in chat. This app is not Vite, and both values are server-only, so they are not prefixed with `VITE_` or `NEXT_PUBLIC_`. No publishable key is used.

`POST /api/stripe/webhook` is in the app and verifies `Stripe-Signature` with `STRIPE_WEBHOOK_SECRET`. It is not registered on the Stripe account yet. Paid status in the Google Sheet stays reliable only after the owner adds that endpoint. The site stays in live mode: do not switch the Stripe account to test mode, and do not put the secret in the repo.

Owner steps, in the live Stripe account:

1. Developers → Webhooks → Add endpoint.
2. Endpoint URL: `https://www.transportinparis.com/api/stripe/webhook`
3. Events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`.
4. Copy that endpoint's signing secret (`whsec_...`) into the Vercel Production environment variable `STRIPE_WEBHOOK_SECRET`.
5. Redeploy production after the variable is saved. Until then the route returns 500 and Stripe will retry.

The webhook marks the sheet row paid when Stripe reports a paid USD Checkout Session, including when the buyer never returns to `/quote/success`. A row that is already paid is not written again. It does not send a Google Ads conversion. The Purchase tag still fires once on `/quote/success`, from the browser, when Stripe reports the session paid. Do not add a second Purchase tag on the webhook or the conversion will double-fire.

How a payment runs:

1. The visitor submits a priced quote on the site.
2. The server saves the quote, then creates a hosted Checkout Session.
3. The browser goes only to a URL that starts with `https://checkout.stripe.com/`.
4. Stripe hosts the card page. The charge settles in the Stripe account that owns `STRIPE_SECRET_KEY`.
5. After payment, Stripe returns the visitor to `/quote/success`. That page marks the quote paid only after it reads a paid session, and the browser fires the Purchase conversion once. `checkout.session.completed` and `checkout.session.async_payment_succeeded` mark the same sheet row paid when the visitor does not come back. A row that is already paid is not written again. The webhook does not fire Purchase.

Test card, only while `STRIPE_SECRET_KEY` starts with `sk_test_`: `4242 4242 4242 4242`, any future expiry, any CVC, any postal code. Do not enter a card when the key starts with `sk_live_`. A completed live payment is a real charge.

The webhook route deploys with the site. It rejects every event until `STRIPE_WEBHOOK_SECRET` is set on Vercel Production and the live endpoint above is registered. Do not point that endpoint at a preview URL, and do not create it in test mode.

Resources: [Stripe support](https://support.stripe.com) and [Stripe MCP docs](https://docs.stripe.com/mcp).
