# AI Creative Studio — Phase 0: Repository Discovery & Technical Plan

Date: 12/07/2026 · Status: **Awaiting owner approval** · Nothing on the live server was changed.

---

## 1. Decision needed from you

**Approve this plan, and tell me where the four Hollywood source documents live.**

I searched the repo, your Google Drive (by title and full text), and the live server. They are not in any of those places. I will not write the Scene Director rules until I have read the real documents.

---

## 2. What exists today (verified, not assumed)

### 2a. This GitHub repo (`command-center`)
| Item | What it is |
|---|---|
| `index.html`, `layout-c.html` | Static preview mock-ups of the Command Center home. No backend calls. |
| `desk-deploy/brandbar.js` + `brand/` | Theme layer (brand bar, 10 themes, crest, backdrops). Staged for upload, not live. |
| `library/` | Layout explorations, crest files, notes, and the compiled courses/ebooks text. |

**Finding:** the repo is **not** the source of the live system. No backend, no database, no tests, no deploy config.

### 2b. The live Command Center (the real system)
Read-only inspection via the Hostinger connector and the approved release `CommandCenter-release-v5-2026-11-22.zip` (sha256 verified: `b90b8cf7…4f16`).

| Layer | Verified fact |
|---|---|
| Host | Hostinger account `u732570899`, site `threadedtruthsapparelco.com`, folders `public_html/desk/` and `public_html/api/` |
| Front end | ~39 plain HTML pages + vanilla JS modules (`navgroups.js`, `cc-operator.js`, `companion-dock.js`, `crm_plus.js` …). No framework, no build step. |
| Backend | **113 PHP scripts** in `api/`, no framework. Shared helpers in `api/svc_lib.php`. |
| Data | **JSON files** in `tt_data/` (outside the web root), file-locked writes (`tt_update`). **No MySQL database for this domain.** (Two MySQL DBs exist on the account, for GGFG and a test site.) |
| Sign-in | One header key `X-TT-Key`. Owner = desk password (min. 16 chars, constant-time compare). Team members = `tm_…` keys stored as salted SHA-256 hashes in `team.json`, max 25. |
| Roles | `owner`, `manager` (all but Team/Keys/server tools), `staff` (24 named scripts). Enforced per PHP script. |
| Audit | `activity.jsonl`: one line per write (POST), newest 5,000 kept. |
| Secrets | `keys.json` in private data folder, overrides `config.php`. Set from the Connections page. |
| AI providers in use | OpenAI (chat `gpt-4o-mini`, web search, images, speech, transcription), ElevenLabs (voice + voice clone), D-ID (talking video), Replicate (images). Monthly usage caps and a cost log (`costs.php`) exist. |
| Release process | Zip + SHA manifest in Drive, in-place `.bak` backups, demo mode (`?demo=1`) for testing. Manual, careful, but not automated. |
| Tests / CI | **None found.** |

### 2c. Hollywood source documents
| Document | Found? |
|---|---|
| Hollywood Motion Picture Bible | **No** |
| Hollywood Script Bible | **No** |
| Scene Variation Bible | **No** |
| Reusable Hollywood Shot Prompt Library | **No** |

Searched: repo (all files), Google Drive title + full text, live desk release. Not yet searched: your computer (not linked to this session), Claude Project knowledge files, Canva.

---

## 3. Twelve departments vs. what's live

| # | Department | Live today (page / API) | Gap |
|---|---|---|---|
| 1 | Hollywood Commercial Studio | `video-studio.html`, D-ID video, ad skills outside the desk | **No Scene Director engine, no brief→script→shot list workflow, no continuity review.** Blocked on source docs. |
| 2 | Cinematic Website Experience | `factory.html` (Site Factory), `pages.html`, `sitefactory.php`, `pagemaker.php` | No hero-film / poster-frame / reduced-motion asset pipeline. |
| 3 | Marketing Strategy Intelligence | `market.php`, `research.php`, `campaign.php`, `playbook.php` | Not tied to workspaces or campaigns as records. |
| 4 | Visual Production Studio | `studio.html`, `art-editor.html`, `vault.html`, `replicate.html`, `ai_image.php` | No continuity checks; one page holds an AI key in the browser (see risks). |
| 5 | E-Commerce Creative | `dstore.html`, `print-files.html`, `gang.html`, `word-quote-files.html`, `shopify.php`, `storebuilder.php` | Strong. Needs workspace tagging. |
| 6 | Social Content Factory | `social.html`, `bank.html`, `publish.html`, `machine.php`, `viral.php` | Strong. Needs per-platform adaptation records. |
| 7 | Advertising Campaign Studio | `campaign.php`, `pixels.php`, ad skills | No campaign object linking brief → assets → results. |
| 8 | Nonprofit Campaign Studio | GGFG has its own site + DB | **Not in the Command Center.** |
| 9 | Brand Development | Brand files on server, `brandbar.js` | No per-workspace brand kit (colors, fonts, logos, voice). |
| 10 | Campaign Intelligence & Analytics | `analytics.php`, `analytics2.php`, `stats.php`, `vitals.php`, `costs.php` | Real data only; no cross-workspace reporting. |
| 11 | Agency Operations | `team.html`, `projects.php`, `clients.php`, `invoices.php`, `callcal.html`, `activity.html` | No approvals, revisions, or per-client isolation. |
| 12 | Creative Intelligence Library | `library.php`, `vault.html` | No structured prompt/scene library. |
| — | AI Product Knowledge & Assessment | `connections.html`, `connectors.php`, `keys.php` (connection status only) | **No product registry, no version/pricing verification, no quizzes or score tracking.** |
| — | Business Ecosystem registry | Businesses menu group in `navgroups.js` | **No workspace model. All data sits in one shared folder.** |

---

## 4. Security risks (ranked)

| # | Risk | Severity | Fix |
|---|---|---|---|
| 1 | **No workspace isolation.** Every business and client shares one data folder. A staff key that can read `crm.php` reads every client's CRM. | **High** — blocks agency-client work | Workspace model + per-workspace permissions, enforced in one data-access layer (Phase 1). |
| 2 | `art-editor.html` saves an **OpenAI key in browser storage** and calls OpenAI from the browser. | **High** | Route through the server's existing AI engine; delete the browser key field. |
| 3 | "Remember me 12h" keeps the desk password in `localStorage`. Any injected script could read it. | Medium | Server-issued session cookie (HttpOnly, Secure, SameSite=Strict) instead of storing the password. |
| 4 | One shared owner password; no lockout seen on wrong guesses. | Medium | Per-person accounts, rate limit + lockout, optional second factor. |
| 5 | Diagnostic/test scripts sit in the public `api/` folder: `th-diag.php`, `checkout-delivery-test.php`, `load_3gws.php`, `mailtest.php`, `setup-check.php`. | Medium (not yet tested — **NOT VERIFIED**) | Review each; move behind owner check or out of the web root. I will list them; nothing gets deleted without your yes. |
| 6 | Live server and repo have drifted; no tests; manual uploads. | Medium | Make the repo the source of truth; add tests; scripted deploy with backups. |
| 7 | JSON-file storage: no transactions or relational checks across 100+ files. | Medium for new modules | MySQL for new Creative Studio data (below). |

---

## 5. Recommended architecture: extend, don't replace

**Recommendation: keep the PHP + Hostinger stack. Add the Creative Studio as new modules beside the current desk, on a MySQL database, behind one secure data layer.**

Why it wins:
- Your 113 working endpoints, stores, checkout and Stripe webhook keep running untouched.
- MySQL (already included in your Hostinger plan, 3 GB per DB) gives real workspace isolation, foreign keys and backups — the spec requires isolation "at the backend and database level."
- PHP 8.3 runs in this session, so every module gets tested here before it reaches the server.

### Shape
```
public_html/
  desk/                 existing pages (unchanged in Phase 1, except the security fixes you approve)
  desk/studio/          NEW Creative Studio pages (one shell, 12 department tabs)
  api/                  existing scripts (unchanged)
  api/cs/               NEW Creative Studio API
    index.php           single router: auth → workspace check → handler → audit
    lib/db.php          PDO (MySQL on server, SQLite in tests)
    lib/auth.php        session cookie, users, roles, lockout
    lib/ws.php          workspace guard: every query must carry workspace_id
    lib/audit.php       append-only audit table
    lib/ai/             provider-independent adapters (OpenAI, ElevenLabs, Replicate, D-ID) behind one interface
    modules/            registry, brand, campaigns, hollywood, continuity, products, assessments, ops
tt_data/cs_files/       private uploads, served only through an authorized download endpoint
```

### Core data model (Phase 1)
- `users` · `workspaces` (type: owner business / income stream / store / nonprofit / web project / agency client / experimental) · `memberships` (user × workspace × role)
- `income_streams` — **configurable rows, never hard-coded** (seven by default, editable)
- `audit_log` · `files` (workspace-scoped, private)
- Later phases add: `brand_kits`, `campaigns`, `briefs`, `scripts`, `scenes`, `shots`, `prompts`, `continuity_reviews` (PASS/WARN/FAIL/NOT VERIFIED), `approvals`, `revisions`, `ai_products`, `product_updates`, `assessments`, `attempts`.

### Roles
`owner` (everything) · `manager` · `producer` · `staff` · `viewer` — granted **per workspace**. No public sign-up, no client logins, no client portal.

---

## 6. Phase 1 — Platform Foundation (proposed scope)

| # | Work | Owner | Output |
|---|---|---|---|
| 1 | Import live `desk/` + `api/` code into this repo (code only — **no** `tt_data`, keys, or config secrets) | Claude | Repo = source of truth |
| 2 | Create MySQL DB `u732570899_cs` for the Command Center domain | **Needs your yes** (creates a server resource) | Empty DB |
| 3 | Schema + migrations: users, workspaces, memberships, income_streams, audit_log, files | Claude | Migration scripts |
| 4 | Auth: session cookies, per-person accounts, lockout; existing owner key keeps working during transition | Claude | `api/cs/lib/auth.php` |
| 5 | Workspace guard + audit on every request | Claude | `api/cs/lib/ws.php`, `audit.php` |
| 6 | Business Ecosystem Registry screen: create/edit workspaces and the 7 income streams | Claude | `desk/studio/` registry tab |
| 7 | Security fixes #2 and #3 from section 4 | Claude, **your yes before live** | Patched pages |
| 8 | Tests (PHPUnit-style, run here) + Playwright smoke on demo mode | Claude | `tests/` |
| 9 | Deploy script with sha check + backups, same pattern as v5 | Claude | `deploy/` |
| 10 | Screenshots → your approval → go live | You | Live |

### Phase 1 acceptance gate (all must be true, with evidence)
1. A staff user in Workspace A **gets 403** on every Workspace B record (automated test).
2. Workspaces and income streams **persist** after server restart / reload.
3. Every write appears in `audit_log` with user, workspace, action, time.
4. No API key exists in any browser page or browser storage (grep test).
5. Wrong password 5× locks the account for 15 min (test).
6. Existing desk, storefront, checkout (`/api/checkout.php` → 200) and Stripe webhook (→ 400 with no body) answer exactly as before.
7. Mobile + desktop screenshots approved by you.
8. Docs updated.

Estimate: **5–7 working sessions** (estimate).

---

## 7. Later phases (gates set when each starts)
2 Creative Intelligence Foundation · 3 Hollywood Scene Director Engine (**blocked on source docs**) · 4 Visual Production & Continuity · 5 Commercial & Website Experience · 6 Marketing & Content Factory · 7 Agency Operations · 8 AI Products & Integrations · 9 Product Knowledge & Assessment Center · 10 Analytics & Scale.

---

## 8. Blockers
| Blocker | Easiest unblock |
|---|---|
| Hollywood source documents not found | **Upload the four files to Google Drive** (any folder) or tell me where they are. |
| Creating the MySQL database | Say **"yes, create the database."** |
| v5 release: not confirmed whether it went live after 11/22 | I can compare live file hashes to the manifest (read-only) when Phase 1 starts. |

## 9. Later list (parked, not started)
- Bring GGFG's separate site/DB into the Nonprofit department as a linked workspace.
- Decide whether `brandbar.js` theme upload (staged) ships with Phase 1.
