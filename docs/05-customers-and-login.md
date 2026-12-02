# Demo customers and sign-in

Six fictional customers exist in the commercetools project, one per customer-type profile, plus one in two groups. Password for all: `123`.

| Customer | Email | Customer type | Profile data |
|---|---|---|---|
| Jen Demo | jen@example.com | Self-pay | none (no customer group) |
| Priya Shah | priya.shah@example.com | Medical insurance | Bupa, policy BUP-4821907 |
| Marcus Reed | marcus.reed@example.com | Gym member | membership NH-558204 (Manchester) |
| Dana Whitfield | dana.whitfield@example.com | Business | company ACME-LTD (Leeds) |
| Helen Brooks | helen.brooks@example.com | Medical insurance | Aviva, policy AVI-7730114, aged 68 |
| Tariq Hussain | tariq.hussain@example.com | Gym member and medical insurance (two groups) | AXA Health policy AXA-3391025, membership NH-771342 |

Created by `scripts/ensure-customers.mjs` (idempotent; re-run to resync profile fields). Each customer has a customer group (none, `cg-insurance`, `cg-gym-member`, `cg-business`; Tariq has two, held as group assignments), an address and the custom type `nh-customer` (audience, sex at birth, insurer, policy, membership, company code).

## How sign-in works
- `/login` has an email and password form and a **Use demo credentials** button per customer. `/api/demo-customers` lists them; set `DEMO_LOGINS=false` on a deployment that must not show demo credentials.
- `POST /api/login` calls the commercetools customer sign-in, then sets an httpOnly, signed cookie `nh_cust` (8 hours, no password or profile inside). Five failed attempts per email lock that email for a minute.
- `GET /api/me` returns the profile; `POST /api/logout` clears the cookie. This is separate from the site password gate.
- The customer type comes from the commercetools customer group(s). **A signed-in customer in one group skips the customer-type step entirely** and lands on the appointment type, with personal details, insurer and policy, membership number or company code pre-filled. **A customer in two groups** sees "How are you booking?" with only their own types to choose from. Signed-out visitors see all four types, with a "Sign in" hint.
- A booking is linked to the customer (`customerId` on the cart and order) only when the customer has exactly one group and it is the group the booking is priced under. commercetools refuses a cart that sets both a customer and a customer group, and a customer's own group would replace the price group, so a two-group customer, or a self-pay customer booking as insured, is priced under the chosen type and not linked.

## Gotcha: stray CTP_* variables
Next.js does not override variables already in the shell, so `CTP_*` exported for another project win over `storefront/.env.local`. Start the storefront with them unset: `env -u CTP_PROJECT_KEY -u CTP_CLIENT_ID -u CTP_CLIENT_SECRET -u CTP_AUTH_URL -u CTP_API_URL -u CTP_SCOPES npm run dev`. When commercetools is unreachable the catalogue silently falls back to seed data (`/api/source` shows which one is live).
