# Command Center full test report (12/08/2026)

**Result: everything passes.** 3 problems were found during the sweep. All 3 were fixed, re-tested and are live.

Everything below was tested on the **live** site (urbancanvasapparelco.com), on a computer screen (1366 wide) and a phone screen (390 wide).

## Score
| Area | Checks | Pass |
|---|---|---|
| Desk pages, signed out (no data shown, no password) | 60 | 60 |
| Desk pages, demo mode (0 errors, 0 missing files) | 60 | 60 |
| Desk pages on a phone (no sideways scroll) | 60 | 60 (after fix) |
| Main desk, every tab clicked (49 tabs), computer and phone | 4 | 4 |
| AI Creative Studio card on the Dashboard, gold button | 2 | 2 |
| Stores (6 pages × 2 screens × 5 checks) | 60 | 60 |
| Private APIs locked without the desk password | 34 | 34 |
| Domains forward correctly | 2 | 2 |
| Remember-me device pass (local tests) | 12 | 12 |

## What each store check covers
The 6 stores are Urban Canvas home, Say What You Want, Gods of Drip, Tees R 4 Us, DigiVault and Custom. Each one was checked for:
- Page loads (HTTP 200) with 0 script errors.
- 0 missing files.
- No sideways scroll on the phone.
- **Only buy buttons are green.** No other button is green, and no buy button is any other color.
- No expired Black Friday text.

## Problems found and fixed today
1. **Demo mode crashed on 6 pages:** Companion, Voices, Replicate, Page Maker, Grace, and the AI Creative Studio. They now show sample empty screens, and the Studio shows its sign-in. (Fix #29)
2. **Reach (Email + SMS) was too wide on a phone.** The report table now scrolls inside its box. (Fix #30)
3. **Social had a dropdown too wide on a phone.** It now fits. (Fix #30)

## The locked APIs (34)
Each one answers 401 or 403 with no data when there's no desk password:

orders, money, invoices, ledger (summary and CSV), calendar, device, team, keys, stock, analytics2, academy_admin, clients, messages, reach, sell, studio, leadhunt, sitefactory, connectors, library, grace_admin, companion, voices, replicate, pagemaker, stats, contact, subscribe, publish, oe, and the Creative Studio API.

`reviews.php` is public on purpose: it shows approved reviews on the stores.

## Not tested, on purpose
- **A real card payment.** It would charge money. Checkout limits and the order-to-invoice flow were tested locally on 12/07 (Fixes #23 and #25).
- **Signed-in screens on the live site with your real password.** Your password is never used by my tests. Signed-in flows were tested on a private copy with a test password.
