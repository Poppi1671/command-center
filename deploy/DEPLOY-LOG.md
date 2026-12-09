# Deploy log

## 12/07/2026 — Creative Studio Phase 1 (live)
Site: Hostinger u732570899, threadedtruthsapparelco.com (served as urbancanvasapparelco.com).

| Live path | Action |
|---|---|
| MySQL `u732570899_cs` / user `u732570899_csapp` | Created. Password lives only in `api/cs/.cs-config.php` on the server (not in git). |
| `api/cs/` (index.php, lib/, modules/, migrations/, .htaccess files) | New |
| `api/cs/.cs-config.php` | New, server only. Web access → 403 (verified). |
| `desk/studio/index.html` | New. Live hash matches repo. |
| `desk/navgroups.js` | Added "🎬 AI Creative Studio" as the first link in the Make menu. Backup: `desk/navgroups.js.bak-20261207-cs` (web → 403). |

Checks after deploy (all passed):
- `api/cs/?r=setup.status` → 200, DB connected, migrations applied.
- `api/cs/.cs-config.php`, `lib/`, `migrations/*.sql` → 403.
- `api/checkout.php` → 200 (unchanged). `api/stripe-webhook.php` POST no body → 400 (unchanged). `api/companion.php?a=status` → 401 locked (unchanged).
- Live desk in demo mode: Make menu shows the link, it opens the Studio, no page errors.

Undo: upload `navgroups.js.bak-20261207-cs` over `desk/navgroups.js`; remove `desk/studio/` and `api/cs/`.

## How to deploy the next change
1. `php tests/cs_api_test.php` must print 0 failed.
2. Generate an upload URL (Hostinger `hosting_files_generate-upload-url`), upload with TUS (see `deploy/up.sh.example`).
3. Upload order: `.htaccess` locks → lib/modules/migrations → `index.php` last. Migrations run on the next request.

## 12/07/2026 — Security fix: Art Studio Editor (live)
- `desk/art-editor.html`: removed the "OpenAI key" box that saved a key in the browser (`gd_oai`). "Create art" now calls the existing server tool `api/ai_image.php?a=gen` with the desk password; the OpenAI key stays on the server. Any key left in a browser is wiped on page load.
- Backup: `desk/art-editor.html.bak-20261207-cs`.
- Live test: old browser key wiped (null); request goes only to `/api/ai_image.php` (no request to api.openai.com); wrong desk password is refused by the server; no page errors. Live hash = repo hash (`b755c6cf30a30303`).

## 12/07/2026 — Security fix: root .htaccess (live)
Audit found one-time scripts in the site root (deploy-command-center.php, deploy-gradient-glow.php, patch-*-20261029.php,
fixpatch-20261028.php) that rewrite live pages when anyone opens them on urbancanvasapparelco.com (root is served publicly there).
- Added deny rules: those scripts, api/checkout-delivery-test.php, api/setup-check.php, *.orig/.save/.tmp/.sql, *.backup-*, and `_backup*` folders.
- Files were NOT deleted. Backup of the old rules: `.htaccess.bak-20261207-cs` (web → 403).
- Verified: store home 200, desk 200, studio 200, fundraiser 200, checkout 200, Stripe webhook 400 (unchanged), setup-check.php 403, _backup folder 403.

## 12/07/2026 — Desk-password guard: NOT active (host limitation)
- Built `api/_guard.php` (10 wrong desk passwords per device in 15 min → 429). Passed local tests.
- Live: this host runs PHP under LiteSpeed with `user_ini.filename` empty, so `.user.ini` / auto_prepend is ignored. `api/.user.ini` was reset to a comment; `_guard.php` is uploaded but inert.
- The server also sees a different REMOTE_ADDR on most requests from the same client (probe), so per-IP lockout is unreliable here.
- Probe `api/zz-probe-20261207.php` replaced with a 404 stub.
- Real protection now: a long random desk password (20+ characters). Next step if wanted: add a failure delay + global alert inside `svc_lib.php` `tt_is_owner()` (needs a careful edit of the shared auth file).

## 12/07/2026 — Fix #1: Stripe webhook routing + digital delivery (live)
`api/stripe-webhook.php` (repo copy: `api-live/stripe-webhook.php`; backup on server: `api/stripe-webhook.php.bak-20261207-cs`, web 403)
- 3GS checkout sales (`metadata.sell=1`) no longer become empty "apparel" print orders; sell.php / growth_cron record them.
- Digital sales (`metadata.kind=digital`) are fulfilled from the webhook: download token + sale record + buyer email + owner "New digital sale" email.
  Same files, lock and link rule as `digital.php ?a=thanks`, so no duplicate links/emails (tested with retries and multi-item carts).
- Dispute records now store `payment_intent`, so the Money Hub "disputed" flag can match.
- Apparel orders: unchanged. Signature check: unchanged (unsigned POST → 400 verified live).
- Local test: apparel → order; sell → no order; digital → 1 token/1 sale/1 email; retry → no duplicate; 2-item cart → 2 tokens, 1 email.

## 12/07/2026 — Fix #2: customer confirmations + refund/dispute sync (live, same webhook)
- New apparel orders email the customer an "Order confirmed" message once (store name, total, items, "tracking comes when it ships"). Test orders skipped.
- Full refund (`charge.refunded`, refunded=true) switches off digital download links bought with that payment (tokens now store `pi`).
- Dispute records store `payment_intent`. Verified locally; live unsigned POST → 400.

## 12/07/2026 — Fix #3: email import no longer re-subscribes people who opted out (api/reach.php)
- **What:** Reach "Import" now builds one do-not-email list from every opt-out we keep: site subscribers marked unsub, `oe/suppress.json`, oe contacts that are unsubscribed/bounced/complained, and Reach's own unsubscribes. Those people are skipped, and any of them already in Reach are marked unsubscribed. The result now reports `skipped_unsubscribed`.
- **Also:** "Send campaign" now honors the saved send time (`send_at`) instead of always sending now.
- **Tested:** local server with fixtures. The opted-out site subscriber and the unsubscribed oe contact were never added, the suppressed contact already in Reach was marked unsub, and the clean contacts were imported.
- **Live check:** live sha1 matches the build (5d0a3c0c…). Desk actions still answer 401 without a key. The backup answers 403 publicly.
- **Undo:** copy `api/reach.php.bak-20261207-cs` back over `api/reach.php`.

## 12/07/2026 — Fix #4: automatic review and come-back emails respect opt-outs and carry an unsubscribe link (api/auto.php)
- **What:** new `tta_optout()` checks every opt-out list (site subscribers, Reach contacts unsubscribed or bounced, `oe/suppress.json`). Opted-out people are never sent the review-request or come-back email. Both emails now end with a one-click unsubscribe link (the existing `unsubscribe.php`) and the Davenport mailing address, as CAN-SPAM requires.
- **Tested:** unit run. 3 opted-out fixtures were blocked, a clean address passed, and both email bodies were printed with the footer.
- **Live check:** live sha1 matches the build (53ef1947…). The page still answers 403 without the desk password.
- **Undo:** copy `api/auto.php.bak-20261207-cs` back over `api/auto.php`.

## 12/07/2026 — Fix #5: customer emails show the right brand as the sender
- **What:** both mailers take an optional sender name: `_lib.php tt_mail($to,$s,$b,$name='Urban Canvas')` and `svc_lib.php tt_mail($to,$s,$b,$replyTo='',$fromName='')`, where blank means "Threaded Truths". Every old call is unchanged (all 3- and 4-value calls on the server were checked). New brand senders:
  - Digital downloads (webhook and thank-you page): **Dr. Robert D. Graham** (they were "Urban Canvas").
  - Academy sign-in and welcome emails: the Academy brand setting (they were "Urban Canvas").
  - Order confirmation: the store brand.
  - Review and come-back emails: the store brand (they were "Threaded Truths").
- **Not done:** a real Reply-To header. The Hostinger Mail API payload has no known reply-to field, and guessing one could stop all mail. The reply address stays in the email body.
- **Tested:** local stub mailer. Old calls kept "Urban Canvas" / "Threaded Truths", new calls carried the brand, and line breaks in a name were stripped.
- **Live check:** all 6 live sha1s match the builds. Webhook 400 on a bad signature, desk pages 401/403, Academy info 200, digital shop 200.
- **Undo:** restore from `api/_lib.php.bak-20261207-cs`, `api/svc_lib.php.bak-20261207-cs`, `api/stripe-webhook.php.bak-20261207-cs2`, `api/auto.php.bak-20261207-cs2`, `api/digital.php.bak-20261207-cs`, `api/academy.php.bak-20261207-cs`.

## 12/07/2026 — Fix #6: public forms can no longer be used to spam strangers
- **Problem:** contact, chat, Word List and ambassador forms sent an automatic email to any address typed in, and contact and chat quoted the typed message in it. The per-device limits are weak because this host changes the visitor IP per request.
- **What:** new `tt_autoreply_ok($email, $kind, $perDay)` in svc_lib: one auto-reply per address per form per day (3 for Word List, 2 for ambassador), and no more than 40 auto-replies an hour across the site. Contact and chat auto-replies no longer repeat the message. The form still saves, and the owner still gets every message. Sender shows "Urban Canvas Co.".
- **Tested:** local server, stub mailer. The victim address got exactly 1 contact reply and 1 chat reply with no spam text, the owner got all messages, and Word List stopped at 3.
- **Live check:** 5 sha1s match. Spam traps answer 200, bad input 400, ambassadors GET 405 (POST-only as before), desk 403.
- **Undo:** restore `api/svc_lib.php.bak-20261207-cs2` and `api/{contact,chat,subscribe,ambassadors}.php.bak-20261207-cs`.

## 12/07/2026 — Fix #7: team managers can no longer read Robert's private Companion or change keys
- **What (companion.php):** for anyone but the owner, Robert's own Companion (memory, chat history, interview) answers 403 "private to the owner". Key and send-as-Robert actions are owner-only too: `vckey`, `mailkey`, `mailsend`, `mailcancel`, `mailstatus`, `didkey`, `vcadopt`, `vcclone`. Managers keep every other companion.
- **What (research.php):** `a=keys` (DataForSEO and Etsy keys) is owner-only.
- **Tested:** local server with a real manager team key and the owner key. The manager was blocked on Robert's memory, on mailkey and on research keys, and allowed on another companion. The owner was allowed on all.
- **Live check:** sha1s match. Both answer 401/403 without a key.
- **Undo:** restore `api/companion.php.bak-20261207-cs` and `api/research.php.bak-20261207-cs`.

## 12/07/2026 — Fix #8: monthly AI spending caps are enforced, and costs are logged at the true price
- **Problem:** the caps set in Running Costs were displayed but no tool checked them. The Companion logged gpt-4.1 answers at the cheaper gpt-4o-mini price, web searches logged at $0, and AI art images never reached Running Costs.
- **What:**
  - costs.php gains `tt_cost_guard()`, new rates for gpt-4.1 in/out ($2/$8 per 1M tokens) and web search ($0.025 a call), all list-price estimates. Grace and the Lounge get their own cap lines.
  - Companion checks its cap before any action that spends, and logs the model that actually answered.
  - AI art (ai_image) checks the "Pictures" cap and logs each image.
  - Grace (both versions) tells visitors to tap Call once its cap is used up.
  - No cap set = no limit, exactly as before.
- **Not changed:** ElevenLabs. Its own plan quota limits it.
- **Tested:** local server. With the Companion over its $1 cap, chat got a 429 with a plain message and memory still opened. Images under the cap passed through. The Running Costs view lists Grace with its cap.
- **Live check:** 5 sha1s match, and every endpoint gives its usual locked or bad-input answer.
- **Undo:** restore `api/companion.php.bak-20261207-cs2` and `api/{costs,ai_image,grace2,grace}.php.bak-20261207-cs`.

## 12/07/2026 — Fix #9: front-end audit criticals (root scripts, exposed files, security headers)
- **Verified the deploy/patch block:** a harmless probe `patch-zzzprobe-20261207.php` (it only prints "RAN") answered **403**, so the block works and those scripts can't run. The probe was then replaced with a 404 stub.
- **Note:** before this block existed, the front-end auditor's status check opened 8 root scripts once (about 21:44 UTC). Its source review found:
  - The patch-share, patch-desk and patch-royalty scripts were already applied, so they did nothing.
  - The two deploy scripts found no source, so they did nothing.
  - `fixpatch-20261028.php` regenerated 5 *preview* copies. No live store page changed.
- **Hidden (not deleted):** UC_ROLL_MAIN.zip, UC_SKIN.zip, UC_PACK.zip, CC_STORES.zip, ROAD_CODES.zip and companion-install-log.txt now answer 403.
- **Security headers:**
  - Site-wide: HSTS (180 days, no subdomains) and Referrer-Policy.
  - Desk only: X-Frame-Options SAMEORIGIN and CSP `frame-ancestors 'self'`, so the desk can't be framed by another site.
- **Tested:** the desk, the Studio, the home page and /custom/ all load (browser check, no frame errors). The Academy API answers 200. The home page is CDN-cached and will show the new headers when the cache refreshes.
- **Undo:** restore `.htaccess.bak-20261207-cs2` and `desk/.htaccess.bak-20261207-cs`.

## 12/07/2026 — Fix #10: menus organized (front-end audit)
- **Cause of the leak:** cc-config.js rebuilds the Businesses menu, but its list left out Motion Card Builder, Card Scans & Leads and Grace. Links not on any list show in every menu.
- **What:**
  - Those three are now in 💻 3G's Web Solutions.
  - Grant Machine Pro has its own 🤲 GRBH Nonprofit section.
  - Hidden duplicates (still on the page, one code each to bring back in navgroups.js `HIDE`): Marketing (same screen as CRM), the second Social link, the second Lead Hunter, Art Vault and Gang sheet (both opened Crown Studio).
- **Tested:** browser at 1440 and 390 wide, all 6 menus. No leaks, no page errors. Screenshot: docs/menu-businesses-20261207.png.
- **Undo:** restore `desk/navgroups.js.bak-20261207-cs2` and `desk/cc-config.js.bak-20261207-cs`.

## 12/07/2026 — Fix #11: Data Center no longer freezes on "Loading your numbers…"
- **What:** datacenter.js and analytics-plus.js now check the data when it arrives. If the numbers are missing (demo mode, or a server hiccup), they show a plain message with ↻ instead of crashing. Real responses from analytics.php and analytics2.php always carry the checked fields (verified in their code), so signed-in reports are unchanged.
- **Tested:** browser in demo mode at 1440 and 390 wide. Data Center and Analytics both render, with 0 page errors (it was 2 errors and a stuck screen).
- **Undo:** restore `desk/datacenter.js.bak-20261207-cs` and `desk/analytics-plus.js.bak-20261207-cs`.

## 12/07/2026 — Fix #12: phone menu drawer is solid and on top
- **Cause:**
  - The page search bar sits at layer 2147482000, above the drawer at 900.
  - theme-pack.js paints the drawer with a see-through card color, set directly on the element.
- **What (navgroups.js):** while the drawer is open (`html.ccSideDrawer`), the drawer and its veil go above everything, the search bar steps back, and the drawer color is set back to solid #111A2B.
- **Tested:** iPhone 13 emulation in the browser. The element at the search-bar spot is now the drawer. Screenshot: docs/menu-phone-20261207.png. Desktop menus were rechecked: same counts, 0 errors.
- **Undo:** restore `desk/navgroups.js.bak-20261207-cs3`.

## 12/07/2026 — Fix #13: one-click upsell can't double-charge or be used later (api/sell_lib.php)
- **What:** `sl_upsell()` now has three guards:
  - It only works within 2 hours of the purchase, and never on a refunded order.
  - It claims the order under the lock before calling Stripe, so a second click gets "already" or "one moment".
  - It sends Stripe an Idempotency-Key (`sl-<order>-upsell|downsell`), so Stripe itself can't charge twice.
  - `sl_stripe()` gained an optional 4th argument for that key. All 9 existing callers are unchanged.
- **Tested:** local server with a fake Stripe that logs charges. 3 rapid clicks + 1 later click gave exactly **1 charge**, and the order total went up once (2700 → 4600). A 3-day-old order answered "This offer has ended."
- **Live check:** sha1 matches. Unknown order → "Order not found." The thank-you lookup still answers.
- **Undo:** restore `api/sell_lib.php.bak-20261207-cs`.

## 12/07/2026 — Fix #14: "recent buyer" feed shares nothing unless switched on (api/vitals.php)
- **What:** `?a=recent` (first name, city, item) now returns an empty list unless the owner turned the "recent" widget on in Vitals. It now skips test orders (saved as `true`, which the old `'1'` check missed) and refunded orders.
- **Live check:** sha1 matches. `recent` → `{"ok":true,"orders":[]}`, and `cfg` still loads for the stores.
- **Undo:** restore `api/vitals.php.bak-20261207-cs`.

## 12/07/2026 — Fix #15: invoice numbers can't repeat (api/invoices.php)
- **What:** the next number is now the highest number used today + 1 instead of a count. Deleting an invoice used to make the next one reuse a number. The numbering still runs inside the file lock.
- **Tested:** with 001 and 003 on file, the old rule gave 003 (a duplicate) and the new rule gives 004.
- **Undo:** restore `api/invoices.php.bak-20261207-cs`.

## 12/07/2026 — Fix #16: Academy signups are no longer saved as apparel orders (api/stripe-webhook.php)
- **Found:** Blueprint Academy checkouts (`metadata.kind=academy`) reached the apparel branch. The webhook would save a phantom print order and email the new member "Order confirmed - Urban Canvas". Every other checkout type on the server was checked: sell, digital and apparel (spec) are all routed correctly.
- **What:** academy sessions are now skipped as orders (academy.php records the member), and the owner gets a "New Blueprint Academy member" email with name, email and Stripe link.
- **Checked, no change needed:** cancelled and failed Academy payments. academy.php re-checks each membership with Stripe every 12 hours and ends access then.
- **Tested:** signed test events. Academy → owner email only, no order. Apparel → order + owner email, as before.
- **Live check:** sha1 matches. Unsigned post → 400.
- **Undo:** restore `api/stripe-webhook.php.bak-20261207-cs3`.
- **Also reviewed, not changed:** atomic `tt_update`. Readers already take a shared lock, so nothing reads a half-written file. A rewrite of the shared save function would touch every tool for a very small gain.

## 12/07/2026 — Fix #17: every new review waits for the owner's OK (api/reviews.php)
- **What:** new reviews are saved as `pending` (before, they went live at once unless they contained a link). The owner email already says "needs your OK", and the existing Approve button in the desk publishes them. The store already shows "Your review will appear after a quick check." Approved reviews already on the site are untouched.
- **Live check:** sha1 matches, and the public review list still loads.
- **Undo:** restore `api/reviews.php.bak-20261207-cs`.

## 12/07/2026 — Fix #18: mail-test page closed to the public (root .htaccess)
- **What:** `mailtest.php` joined the denied list (with setup-check, deploy-*, patch-*). It showed setup status to anyone and offered an unlimited desk-password guess form. Connectors now covers those checks.
- **Live check:** mailtest 403. The Academy API, reviews and desk respond as before.
- **Undo:** restore `.htaccess.bak-20261207-cs3`.
- **Reviewed, left as is (noted for later):**
  - The Dec 11 goal in Companion and Site Factory is the live sprint goal. Set the next one after Dec 11.
  - `clients.php` accepts `?k=`. It may be used from another site, so it was not changed blindly.
  - `seen.php` trusts X-Forwarded-For. It only affects preview view counts.

## 12/07/2026 — Fix #19: course, download and 3GS Checkout sales stay out of the print queue (api/money_lib.php)
- **Found (was "NOT VERIFIED"):** `tts_load_orders()` pulls every paid Stripe checkout, so digital downloads, Academy memberships and 3GS Checkout sales showed in Orders as "New" shirts to print, under "Threaded Truths".
- **What:** those sessions are tagged `kind` = digital / academy / 3gs and get a clear store name ("Digital store", "Blueprint Academy", "3GS Checkout"). Their default status is "archived" (done), so they never enter the print queue. They still count in money totals. Apparel orders are unchanged.
- **Also:** removed a stray space before `<?php` on line 1 that sent a blank byte ahead of every money and orders response.
- **Tested:** fake Stripe list. The shirt order stayed `new`, and the digital, academy and 3gs sales were labeled and `archived`.
- **Live check:** sha1 matches. orders, money, stats, ship and analytics2 all answer the normal locked JSON (no errors).
- **Undo:** restore `api/money_lib.php.bak-20261207-cs`.

## 12/07/2026 — Fix #20: store pages, all 6 in one pass (approved: "Proceed with all suggestions and all fixes")
- **Pages:** `/`, `/say-what-you-want/`, `/gods-of-drip/`, `/tees-r-4-us/`, `/digivault/`, `/custom/`. Copies in `stores/`.
- **Expired banner:** "FREE SHIPPING on every bundle until Black Friday" now reads "FREE SHIPPING on every bundle". Bundles still ship free (checkout.php).
- **Hero video 404s:** the hero video script now stops unless `window.HERO_VIDEO_ON` is set. No more missing-video requests.
- **Gods of Drip:** broken hero photo `assets/img/photo_hero.webp` swapped for the real product photo `/assets/i/i1z_10aw.webp`.
- **Button colors:** only buy buttons are green (#1B7F3B). Chat bubble and selected tabs are brand gold (#C9A24E). DigiVault bundle add and /custom/ Buy and Keep buttons forced to the same buy green (no mixed greens).
- **digivault-creatives.com:** it 302-forwards to `/digivault/`, so it carries the same fix. Nothing to upload there.
- **Tested live:** 1366 and 390 wide on all 6 pages. 0 page errors, 0 404s, 0 broken images, no sideways scroll, colors as above. sha1 of every live file matches the build.
- **Undo:** restore `<page>.bak-20261207-cs` for each page.

## 12/07/2026 — Fix #21: desk menu (desk/sidebar-v2.js, desk/navgroups.js, desk/index.html)
- **Found:** clicking "Today" (or any open menu) folded it shut, so the menu looked empty. A second click opened it again.
- **What:** clicking an open menu now keeps it open. Only one menu shows at a time, so the fold-up added nothing.
- **Also:** the hide list for duplicate link buttons (`ccHunt2Btn`, `ccSocialBtn`) lost to a stronger sidebar rule, so a second "Lead Hunter" showed under Today. Its rule now wins. Lead Hunter and Social are still under Grow.
- **Cache:** sidebar-v2 `?v=5`, navgroups `?v=37`.
- **Tested live (demo mode), 1366 and 390 wide:** Today shows 10 tabs on load, after 1 click and after 2 clicks. Sell shows 16. 0 page errors.
- **Undo:** restore `desk/sidebar-v2.js.bak-20261207-cs`, `desk/navgroups.js.bak-20261207-cs2`, `desk/index.html.bak-20261207-cs`.
- **Parked (Later):** "Remember me" keeps the desk key in the browser for 30 days (approved 11/29). A safe fix needs a server-issued device token across every API. Not rushed, to avoid locking the owner out.

## 12/07/2026 — Fix #22: "Ship by" reminders now clear (api/calendar.php)
- **Found:** the calendar read only the raw order files. The desk saves "shipped / archived" in `order_status.json`, so marking an order shipped never removed its "Ship by" reminder, in the desk calendar or the Google/phone feed.
- **What:** the calendar now reads `order_status.json` too and skips shipped, delivered, archived, refunded and canceled orders. Fully refunded orders (from the refund files) drop off as well.
- **Tested locally:** 4 orders: open, shipped, archived, fully refunded. Only the open order shows "Ship by".
- **Live check:** sha1 matches. No password: 403 (locked, as before). Bad feed link: 404.
- **Undo:** restore `api/calendar.php.bak-20261207-cs`.

## 12/07/2026 — Fix #23: "Delivered" status + one-tap invoice from any order
- **Delivered:** orders now go New → OK to print → Printed → Shipped → **Delivered** → Archive. There's a "Delivered" filter and a green status tag. Updated everywhere that reads status: `orders.php` (accepts it), `money_lib.php` (profit counts it as printed and shipped), `stock.php` (blanks deducted), `analytics2.php` (ship-time stats), `calendar.php` (Ship-by clears; done in #22).
- **🧾 Invoice button** on every order card (`desk/index.html`) → `invoices.php` op `from_order`.
  - Builds a **Paid** invoice from what the order holds: one Merchandise line listing every piece, then rush, processing and shipping. Any leftover becomes "Sales tax" (or a discount). The invoice total always equals what the customer paid.
  - Re-tapping opens the same invoice. No duplicates.
  - The invoice keeps its order link when edited later.
  - Fully refunded orders are marked "Refunded".
- **Print queue:** it already existed (Production tab, grouped by product, color, size and side). No change needed.
- **Tested:**
  - Local: an order with a cart totals $134.26 = $115 + $1.99 + $8.99 + $8.28 tax. An order without a cart totals $20. A second tap returns the same invoice. Unknown order: "Order not found". No password: 403.
  - Customer invoice page renders "PAID".
  - Live desk (demo), 1366 and 390 wide: Delivered filter and buttons show, and Invoice opens `/invoice/?id=…&t=…`. 0 errors.
- **Undo:** restore `api/{orders,money_lib,analytics2,stock,invoices}.php.bak-20261207-cs4` and `desk/index.html.bak-20261207-cs4`.

## 12/07/2026 — Fix #24: Shopify custom orders now land in the Order Desk (api/shopify_orders_lib.php, orders.php, money.php, desk/index.html)
- **Found:** with the Shopify checkout switch on, custom apparel carts are paid in Shopify and never came back. No Order Desk card, print queue, stock deduction, profit or Ship-by reminder.
- **What:** new `shopify_orders_lib.php` (read-only against Shopify) pulls PAID / partly refunded / refunded orders **tagged `custom-order`** from the last 60 days into `tt_data/orders/shopify-<id>.json`, in the same format the Stripe webhook writes. The cart ref ("Order ref") links the full design details.
  - Gifts4us dropship sales (no `custom-order` tag) are never imported.
  - Unpaid drafts are skipped.
  - Refunds become `tt_data/refunds/shopify-<id>.json`, so profit and status follow.
  - Cancelled orders are archived (only if not already being worked).
- **When:** whenever Orders or Money loads (not the fast first load), at most every 10 minutes. `orders.php?sync=shopify` forces a run. Timeouts are 8 seconds, and errors are swallowed, so the desk never breaks. Not connected: does nothing.
- **Desk:** Shopify order cards show a "Shopify" button (opens the order in Shopify admin) instead of "Stripe".
- **Tested:** against a fake Shopify server with 5 orders:
  - Paid with cart: in, with the right store, cart and profit.
  - Partly refunded: in, $20 refunded.
  - Unpaid: skipped. Dropship: skipped.
  - Cancelled: in and archived.
  - The 2nd load was throttled. Forced re-run made 0 duplicates.
- **Live check:** hashes match. orders and money answer 403 without the password. The lib answers 404 to the web. Desk demo: 0 errors.
- **Undo:** remove `api/shopify_orders_lib.php`. Restore `api/{orders,money}.php.bak-20261207-cs5` and `desk/index.html.bak-20261207-cs5`.

## 12/07/2026 — Fix #25: checkout rate limit (api/checkout.php)
- **Found:** every anonymous checkout POST writes a cart file and opens a Stripe session, with no limit. That risks filling the disk and abusing the Stripe API.
- **What:** at most 20 checkout tries per visitor per 10 minutes (hashed IP, `tt_data/checkout_limits.json`, file lock). Over the limit, the visitor sees a friendly message with the phone number (429).
- **Disputes (audit item):** already fine. The dispute record stores `payment_intent`, so the DISPUTE tag works. No change.
- **Tested:**
  - Local: 20 tries answered normally, the 21st and 22nd got 429.
  - Live: empty cart → "Your cart is empty." (400). A real 1-item cart → Stripe checkout link (200). Stopped before the payment page; that session just expires.
- **Undo:** restore `api/checkout.php.bak-20261207-cs`.

## 12/07/2026 — Fix #26: sign-in carries into every desk page; demo mode works everywhere (27 desk pages, desk/demo.js, desk/index.html)
- **Found:**
  - Desk pages opened in a new tab lost the sign-in. Messages, Reach, 3GS Checkout and Content Studio had no remember-me startup, so they showed "Sign in first" even for the owner.
  - Demo mode (`?demo=1`) never reached those pages.
- **What:**
  - **Startup line (`cc-boot`) on 27 pages:** addons, analyzer, app-maker, apps, billing, blocks, bookings, checkout, content-studio, gallery, headlines, heat, intake, kanban, launch, leads, messages, motioncard, og, organic, photos, prompts, proposals, reach, refs, tools, web-studio. It restores the sign-in from remember-me and loads demo mode only in a demo session. Normal use is otherwise unchanged.
  - **`demo.js` v3:** links to other desk pages keep `?demo=1`. Unknown screens get valid empty replies (`{ok:true}`). Sell, Messages, Lead Hunter, Reach and Content Studio get real empty-shape samples captured from the server code. Copies in `desk/pages/`.
- **Tested live:**
  - All 27 pages in demo: 0 sign-in walls, 0 page errors.
  - Remember-me restores the sign-in on 26 of 27. Photos clears a wrong key by design.
  - Signed out: no key leaks.
  - Main desk demo: 49 tabs clicked, 0 errors at 1366 and 390. The demo link keeps `?demo=1`.
- **Security check:** old `_backup_*`, `_backups`, `_inst*`, `_cp*`, `_install`, `fix`, `tt-practice` folders all answer 403 from the web.
- **Undo:** restore `desk/<page>.html.bak-20261207-cs`, `desk/demo.js.bak-20261207-cs`, `desk/index.html.bak-20261207-cs6`.

## 12/07/2026 — Fix #27: AI Creative Studio featured on the Dashboard; menu organized; "All apps" in the menu (desk/navgroups.js v39, desk/index.html)
- **AI Creative Studio:**
  - A featured card at the top of the Dashboard: "One studio. Every business. Built by faith.", with 3 starter steps.
  - "Open the Studio" opens `studio/` (its own private sign-in). "All Make tools" opens the Make menu.
  - Brand gold buttons. A small observer keeps them gold, because a desk theme script repaints link buttons inline. It's bounded: about 4 repaints in 3 seconds, no loop.
  - It's also **first under Make**.
- **Menu audit (live, demo):**
  - 6 menus, 92 items: Today 11, Sell 16, Make 12, Grow 12, Businesses 29, Money 13. No duplicates; the second Lead Hunter and second Social were hidden in #21.
  - Every one of the 64 desk pages is reachable. 30 tool pages open from the **All apps** page, which was buried inside a tab. It's now a permanent menu item: **Today → 🧩 All apps (every tool)** (65 tools).
- **Tested live, 1366 and 390 wide:** the card is first with gold buttons, no sideways scroll, 0 errors. The All apps link is visible and opens. Main desk demo: 49 tabs, 0 errors. Today menu stays open on re-click.
- **Undo:** restore `desk/navgroups.js.bak-20261207-cs3` and the previous `desk/index.html` backup.

## 12/07/2026 — Fix #28: Tax & Ledger page + sales tax only on apparel (api/ledger.php, api/money_lib.php, desk/ledger.html, Money menu)
- **Sales tax fix (`money_lib.php`):** the 7% absorbed Polk County tax was charged against every sale. Digital downloads, Academy memberships and 3GS web services are no longer taxed. Profit on those goes up by the tax that was wrongly taken out.
- **New `ledger.php`** (desk password):
  - `?a=summary&year=` gives month-by-month and quarter totals: orders, gross, refunds, net, shipping, taxable sales, FL sales tax, card fees, blanks, postage, profit.
  - `?a=csv&year=` downloads the ledger (every paid order plus every paid invoice not made from an order). Test orders and draft invoices are left out.
  - Partial refunds reduce tax in proportion. Spreadsheet formula text in customer names is neutralized.
- **New page:** **Money → 🧾 Tax & Ledger** (`desk/ledger.html`). Year picker, yearly and quarterly sales-tax cards, a monthly table with quarter subtotals, a CSV download and Print. Demo mode shows sample numbers.
- **Tested:**
  - Local: $134.26 order = $123.28 taxable / $8.07 tax. A $107 order half refunded = $3.50 tax. A paid $535 invoice = $35 tax. The test order and draft invoice are left out. No password: 403.
  - Live: menu link and page work at 1366 and 390 wide, 0 errors. The main desk still clicks through 49 tabs with 0 errors.
- **Note on the page:** tax comes from Settings. Card fees and blanks are estimates. Confirm with your accountant before filing.
- **Undo:** remove `api/ledger.php` and `desk/ledger.html`. Restore `api/money_lib.php.bak-20261207-cs6`, `desk/demo.js.bak-20261207-cs2`, `desk/index.html.bak-20261207-cs7`, `desk/navgroups.js.bak-20261207-cs4`.

## 12/08/2026 — Fix #29: Remember-me uses a cancelable device pass, not the desk password (api/device.php, desk/cc-boot.js, desk/factory-link.js, 60 desk pages, desk/demo.js)
- **Before:** "Remember me" kept the real desk password in the browser for 30 days. 4 different copies of the start-up code were spread over the pages. The "12h" copy erased the save on some pages.
- **Now:**
  - After sign-in, the desk asks `api/device.php?a=issue` for a **device pass** (`dvt_…`, random, 30 days) and keeps only that. The password is no longer stored on the device.
  - A new tab swaps the pass for that tab's sign-in (`?a=redeem`). The sign-in lives only in that tab.
  - **Lock** cancels the pass on the server (`?a=revoke`). `?a=list` and `?a=revoke_all` (desk password) show or cancel every device.
  - Passes are stored only as hashes (`tt_data/device_passes.json`). Wrong passes: 30 tries per 10 minutes per device, then 429.
  - Old saves still work once and are upgraded to a pass automatically. Team keys (`tm_`) keep their own save. Demo mode never gets a pass.
  - One shared start-up file, `desk/cc-boot.js`, now runs first on all 60 desk pages (and the Studio). It replaces the 4 old copies and the inline demo code. On pages that load demo mode themselves, it runs right after it, so demo never loads twice.
- **Demo mode fixes (`demo.js`):** sample answers for Companion, Voices, Replicate, Page Maker, Grace and the Studio. These 6 pages crashed in demo before. Sample answers now win even for POST reads. Helper files use absolute paths, so the Studio subfolder doesn't 404.
- **Tested:**
  - Local, 12 of 12 pass: signed out, pass saved with no password, new tab signs in, old save upgraded, Lock cancels on the server (403), cancelled pass shows sign-in, demo loads once, demo never saves a pass, 0 errors.
  - Live: all 60 pages signed out (a fake pass is cleared, no key) and in demo (demo.js once, 0 errors, 0 missing files). That's 120 of 120.
  - The API answers locked without a password (403). A bad pass gets 403. GET redeem gets 405.
- **Undo:** restore `desk/<page>.html.bak-20261208-cs29`, `desk/factory-link.js.bak-20261208-cs29`, `desk/demo.js.bak-20261208-cs29`. Delete `api/device.php` and `desk/cc-boot.js` only after the pages are restored.

## 12/08/2026 — Fix #30: phone fit for Reach and Social + full test sweep (desk/reach.html, desk/social.html, docs/TEST-REPORT-20261208.md)
- Reach: on a phone, tables now scroll inside their box (the page was 587 wide on a 390 screen). Social: dropdowns are capped at screen width.
- **Full sweep:** 294 checks, all passing. See `docs/TEST-REPORT-20261208.md`.
- **Undo:** restore `desk/reach.html.bak-20261208-cs30` and `desk/social.html.bak-20261208-cs30`.

## 12/08/2026 — Final playbook published
- "Command Center Playbook — Updated 12/08/2026" (private doc): start here, menus, AI Creative Studio, orders → invoice → delivery, tax & ledger, device sign-in and demo, stores and design rules, daily and weekly routines, all 30 fixes, test results, owner action list, Later list, undo steps.

## 12/08/2026 — Fix #31: AI Creative Studio Phase 2 — campaigns, approvals, results, Prompt Library (api/cs/migrations/002_creative.sql, api/cs/modules/creative.php, desk/studio/index.html)
- **New tables (MySQL, added automatically on the first request):** campaigns, creative assets, asset versions, reviews, library, results. Each one is tied to a workspace.
- **Campaigns** (inside each workspace): plan (goal, success metric, audience, offer, channels, budget, dates, status). **Make creative brief** merges the plan with the workspace brand kit and the house rules. It's a plain template; no AI and nothing invented.
- **Creative pieces:** Draft → Waiting for review → Approved → Published. Staff draft, producers send for review, managers approve or ask for changes (a note is required). Editing an approved or published piece makes a new version that needs review again. Every version and decision is kept (History).
- **Review queue:** everything waiting, oldest first, across the workspaces you manage.
- **Results:** managers type in real numbers (spend, impressions, clicks, orders, revenue) and must name the source. Totals show ROAS, cost per order, cost per click and click rate.
- **Prompt Library:** shared items (owner) plus per-workspace items. Search, category filter, "Copy to use" (counts uses), archive (never deleted).
- **Studio Home:** live counts (active campaigns, waiting for review, approved pieces, library items). Departments 7, 10, 11 and 12 now say "Working now" and open the new tools. The address bar and Back button now move between Studio screens.
- **Tested:**
  - API: Phase 2 suite 46 of 46 on SQLite **and on MySQL/MariaDB**. Phase 1 suite 40 of 40 on both. This includes isolation: a client-A manager gets 404 on every client-B campaign, asset, result and library item.
  - Browser (private copy): 22 of 22. Setup, campaign, brief, piece, review, approve, results (ROAS 2.9x), history, library. Phone 390 wide: no sideways scroll on 4 screens. 0 page errors.
  - Live: files match, the migration ran (setup.status 200), new actions answer 401 signed out, the migration file answers 403 from the web, and the Studio page has 0 errors at 1366 and 390.
- **Undo:** restore `desk/studio/index.html.bak-20261208-cs31` and remove `api/cs/modules/creative.php`. The new tables can stay (unused) or be dropped by hand.

## 12/08/2026 — Fix #32: AI Creative Studio Phase 6 — Content Factory (api/cs/modules/factory.php, desk/studio/index.html)
- **New panel on every campaign: Content Factory.** It turns the campaign into ready-to-edit **Drafts** that go through the normal review. Plain templates filled from the campaign, the brand kit and real entered results. No AI and nothing invented: every unknown is a [bracket]. Running a kit again skips pieces that already exist.
  - **Social (one piece → every platform):** Instagram feed, Reels, Facebook, TikTok, YouTube Shorts, X, LinkedIn, Pinterest, Threads, email and SMS (11). Each carries the platform size and limit. The caption plus the call to action is cut at a sentence to fit, with room for tags, and the cut is flagged. SMS stays under 160 with "Reply STOP to stop". Email subject under 50.
  - **Fundraiser kit (GGFG / GRBH), 10 drafts:** flyer, outreach email, phone script, 3 follow-ups, group-order steps, launch timeline, thank-you and partnership ask. GGFG promise: no upfront cost, zero risk, we only succeed when you do. Totals stay [real total] until you fill them.
  - **Product launch kit, 4 drafts:** listing with price and margin (card fee estimate 2.9% + 30¢; warns under 40%), launch checklist (the POD checklist), 3-email flow and 3 ad angles (uses the brand voice).
  - **Strategy sheet:** objective, metric, offer, 4 phases dated from the start date, day 3/7/14 keep-fix-kill checkpoints, revenue ladder, this campaign's real results and the business's results by channel. Show it, copy it, or save it as a piece.
  - **Length counter** under every platform piece: "X (Twitter) (caption + call to action): 236 of 280". It turns red when too long.
- **Departments now working:** Social Content Factory, Nonprofit Campaign Studio, E-Commerce Creative and Marketing Strategy (8 of 12 working). Still planned: Visual Production (Phase 4), Cinematic Website (Phase 5). Hollywood (Phase 3) waits on the 4 source documents.
- **Tested:**
  - API: Phase 6 suite 33 of 33, Phase 2 46 of 46, Phase 1 40 of 40, on SQLite **and on MySQL/MariaDB** (238 runs, 0 failures). Includes: viewer can't run a kit (403); another client gets 404 on the campaign, the strategy and the source piece; margin math $25 − $4.50 − $3.00 − $1.03 = $16.47 (66%); real results flow into the strategy sheet; audit log entry per kit.
  - Browser (private copy): 12 of 12. Make 11 platform versions, none over its limit, live margin, launch and fundraiser kits, strategy dates, counter warns when too long, department page, phone 390 with no sideways scroll, 0 page errors. Screenshots: `docs/content-factory-20261208.png`, `docs/content-factory-phone-20261208.png`.
  - Live: files match, new actions answer 401 signed out, the module answers 403 from the web, the Studio page has 0 errors at 1366 and 390. The owner account is set up (setup.status: needs_setup false).
- **Undo:** remove `api/cs/modules/factory.php` and restore `desk/studio/index.html.bak-20261208-cs32`. No database changes.

## 12/08/2026 — Fix #33: AI Creative Studio Phase 4 — Visual Production & Continuity (api/cs/modules/visual.php, api/cs/migrations/003_visual.sql, api/cs/modules/creative.php, desk/studio/index.html)
- **Continuity references (every workspace):** save what must look the same in every image and video: a person, garment, product, logo, setting or style. Each one has locked details ("keep exactly"), things to avoid, and an optional real photo from Private files (must be an image from the same workspace). Managers can archive a reference.
- **Visual Production panel (every campaign):** build an image or video prompt from subject, setting, lighting, camera, style, mood, motion (video only), aspect ratio (1:1, 4:5, 9:16, 16:9, 2:3) and negatives. Picked references write in their KEEP EXACTLY lines, their photos and their avoid lists. Standard negatives are always added (no fake logos, no warped hands or text, no generated product mockups). Preview it, or save it as a Draft piece linked to its references.
- **Continuity check (approval gate):** a piece with references can't be approved until a manager passes the check on its current version. The checklist has 4 standard items plus one per locked reference. A failed check sends the piece back to "changes" with a review note listing what failed. A new version needs a new check.
- **Departments now working:** 9 of 12. Still planned: Cinematic Website (Phase 5). Hollywood (Phase 3) waits on the 4 source documents.
- **Tested:**
  - API: Phase 4 suite 39 of 39, plus Phase 6 33/33, Phase 2 46/46, Phase 1 40/40, on SQLite **and** MySQL/MariaDB. Includes: viewer can't save (403); another client's reference or photo gets 404; a non-image file is refused; approval blocked (409) until the check passes; a failed check sets "changes"; a new version needs a new check; audit entries.
  - Browser (private copy): 13 of 13. Reference with photo, preview, save, approval blocked before the check, 6-item checklist, approval after passing, department page, phone 390 with no sideways scroll, 0 page errors. Screenshots: `docs/visual-production-20261208.png`, `docs/visual-production-phone-20261208.png`.
  - Live: all 4 files match; setup.status 200 (migration runs); new actions answer 401 signed out; the module and migration answer 403 from the web; Studio page 0 script errors at 1366 and 390, no sideways scroll.
- **Undo:** remove `api/cs/modules/visual.php`, restore `api/cs/modules/creative.php.bak-20261208-cs33` and `desk/studio/index.html.bak-20261208-cs33`. The 3 new tables can stay (unused).

## 12/08/2026 — Fix #34: AI Creative Studio — all remaining phases (5, 3 board, 7, 9, 10) (api/cs/modules/production.php, ops.php, knowledge.php, api/cs/migrations/004_production.sql, desk/studio/index.html)
- **Cinematic Website (Phase 5), on every campaign:**
  - Hero experiences built from your **real uploaded** films and stills. You pick a desktop film (16:9), a phone film (9:16), a poster frame and a phone poster from Private files.
  - Readiness check:
    - Red: no film, no poster, no headline, no button, no film description.
    - Amber: film over 8 MB, phone film over 4 MB, or no phone version.
  - **Embed code:** the film plays muted on a loop on computers, the phone film plays on phones, and visitors who turn motion off see the still poster. Text is escaped. The button uses the brand gold, not green.
  - **Download** buttons save each file already named for upload (e.g. `hero-1-desktop.mp4`).
  - **Website kit:** 4 drafts (landing page copy, desktop film prompt, phone film prompt, poster frame prompt). Real offer and tagline only, and proof stays [blank] until you have it. Picked references go into the film prompts, which then need the continuity check.
- **Hollywood production board (Phase 3, without the bible rules):**
  - Scenes (location, time, action, dialogue) and shots (size, length, angle, movement, lens, what we see, references to keep). Totals for scenes, shots and seconds.
  - A shot list to copy.
  - "Make shot prompts" writes one video prompt per shot with its references linked, so the continuity check gates approval. Running it again makes no duplicates.
  - The Scene Director rules from the 4 Hollywood documents are **not** included and say so on screen.
- **Assignments and My work (Phase 7):**
  - A manager gives any piece to one person (staff and up on that workspace, or the owner) with a due date and a note.
  - Pieces show who has them and an Overdue tag. **My work** lists your pieces with overdue first.
- **Report: all businesses (Phase 10):**
  - Totals, results by business and results by channel, from entered results only, with a date range.
  - Each person sees only the businesses they belong to.
- **AI Knowledge (Phase 9):**
  - The AI tools registry starts empty on purpose. Each tool has its vendor, version, price as shown on its page, the page you checked and the date. Anything not checked in 30 days shows "Check again". The owner edits it.
  - Quizzes are written by the owner and taken by anyone signed in. Grading happens on the server, answers are hidden from takers, and every score is kept. The owner sees everyone's scores; others see their own.
- **Small fixes:** a new message replaces the old one instead of stacking. Home now reads "12 of 12 departments working · Hollywood rules wait on your documents".
- **Tested:**
  - API: new suite 90 of 90, plus 40/46/33/39 in the earlier suites, 248 tests on SQLite **and** MySQL/MariaDB with 0 failures. Covered: roles (viewer, staff, manager, other client gets 404), file-type checks, https-only links, escaping, no duplicate kits or prompts, report scoping and date range, hidden quiz answers, audit entries.
  - Browser (private copy): 25 of 25, including the named download, the overdue tag, report totals, quiz grading, phone width 390 on 4 screens with no sideways scroll, and 0 page errors. Screenshots: `docs/website-hero-20261208.png`, `docs/production-board-20261208.png`, `docs/production-board-phone-20261208.png`, `docs/report-all-businesses-20261208.png`, `docs/ai-knowledge-20261208.png`.
  - Live: all 5 files match; setup.status 200 (migration runs); 10 new actions answer 401 signed out; modules and migration answer 403 from the web; Studio page 0 script errors at 1366 and 390.
- **Undo:** remove `api/cs/modules/production.php`, `ops.php` and `knowledge.php`, then restore `desk/studio/index.html.bak-20261208-cs34`. The new tables can stay (unused).

## 12/08/2026 — Fix #35: AI Creative Studio — "Make image (AI)" with spending guardrails (api/cs/modules/ai.php, api/cs/migrations/005_ai.sql, api/cs/modules/visual.php, desk/studio/index.html)
- **New button on image prompt pieces: Make image (AI).**
  - Who can use it: managers and the owner only.
  - Quality choices: Low (about $0.01), Medium (about $0.04) and High (about $0.17). These prices are estimates.
  - **It asks before every call:** "This charges about $X to your OpenAI account. Make the picture?"
  - It uses the OpenAI key already saved for AI art. The key stays on the server and is never sent to the browser.
  - The picture is saved privately in the workspace's files and attached to the piece as a **new version**. The piece goes back to Draft and needs review, plus the continuity check if it has references.
- **Guardrails:**
  - A Studio limit of 20 pictures a day. A failed call doesn't count toward it.
  - The Running Costs monthly cap for Pictures is checked first, and every picture is logged there.
  - Each call is recorded with its estimated cost and added to the audit log.
  - Approved pieces are locked.
  - The Visual Production panel shows what's been used today and the estimated spend this month.
- **Bug fixed (from Phase 4):** when optional fields were empty, the one-line prompt read "Gold crown, ." It now joins only the filled-in parts.
- **Video:** not built. The server holds no video-making service key; D-ID only makes talking avatars.
- **Tested:**
  - API: AI suite 23/23 against a **fake OpenAI server (no money spent)**. The full set is 271 tests on SQLite **and** MySQL/MariaDB with 0 failures. Covered: roles, other client gets 404, quality and size sent correctly, the one-line prompt is the one sent, model fallback, plain-English OpenAI refusal, daily limit, Running Costs cap, wrong or missing key, key never returned, approved pieces locked, audit log.
  - Browser (private copy with the fake OpenAI): 7 of 7. Covered: price shown before spending, picture shown on the piece, version 2 as Draft, gold button, phone 390 with no sideways scroll, 0 errors. Screenshots: `docs/ai-picture-20261208.png`, `docs/ai-picture-phone-20261208.png`.
  - Live: all 4 files match; setup.status 200 (migration runs); ai.status and ai.image answer 401 signed out; the module answers 403 from the web; Studio page 0 script errors at 1366 and 390. **Not tested live:** a real paid picture, since that would spend money. Press it once yourself on a Low-quality piece.
- **Undo:** remove `api/cs/modules/ai.php`, then restore `desk/studio/index.html.bak-20261208-cs35` and `api/cs/modules/visual.php.bak-20261208-cs35`. The `cs_ai_runs` table can stay.

## 12/08/2026 — Fix #36 (LIVE 12/09/2026): Video Express and Artistly hand-off in the Studio (desk/studio/index.html)
- **Neither app has an API**, so the server cannot call them. Instead:
  - **Video prompt pieces:** a "Make video (Video Express)" button.
  - **Image prompt pieces:** a "Make image (Artistly)" button.
  - Each button opens a **step-by-step box on the piece**. The box has numbered steps that stay on screen, the prompt written for that app, Copy prompt, a direct **Open Video Express ↗ / Open Artistly ↗** link, and Close steps.
  - Video Express steps: set Vertical 9:16 (or 16:9), Text To Video, Photorealistic, **UNCHECK "Share in the public gallery"**, wait 3 to 4 minutes, then find the clip in My AI Videos.
  - Artistly steps: T-Shirt Designs, High Quality, Private, quantity 1, the piece's size, then check every letter in the full-size view.
  - **Attach finished file** (staff and up) uploads the downloaded clip or image to the workspace's private files and attaches it as a new version that needs review. Videos play on the piece and images show on it.
- **Tested** (private copy): 13 of 13. Covered: steps box with 7 Video Express steps, the public-gallery step, the copied prompt is the one-line version only, both direct links open the right app, the Artistly size, close, video and image attach as version 2 with a player or picture, phone 390 with no sideways scroll (also with the steps open), and 0 page errors. Screenshots: `docs/video-express-steps-20261208.png`, `docs/video-express-steps-phone-20261208.png`. No server code changed, so the 271 API tests still apply.
- **Not live yet:** the Hostinger connector renamed its upload tool during this session, so the upload key could not be refreshed. To ship it: make a backup copy `desk/studio/index.html.bak-20261208-cs36` of the live file, upload this file, then cmp-check it.

### 12/09/2026 — Fix #36 shipped live
- Fresh upload key. Drift check: the live Studio page matched the pre-change copy byte for byte.
- Backup uploaded: desk/studio/index.html.bak-20261208-cs36 (verified).
- Uploaded desk/studio/index.html. Raw read-back matches the repo byte for byte. The public page serves the hand-off code.
- Live check: 1366 and 390 wide both return 200, with no sideways scroll. The only console error is the expected 401 while signed out.
- Rollback: copy index.html.bak-20261208-cs36 over index.html.
