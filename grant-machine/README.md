# Grant Machine Pro (preview, not live)

Full client grant service app. Open `index.html` from a web server (it fetches grants.json, meta.json, master-prompt.txt).

Screens: Dashboard · Find grants (1,351 Grants.gov grants, 0-100 fit score) · Clients (full intake A-L, GAPS, READINESS, document CHECKLIST, FAST INTAKE) · Match Report ($97) · Grant workspace (Overview, Capture, Screen = eligibility + GO/NO-GO + COMPLIANCE, Checklist, Schedule + .ics, Requirements matrix, Draft with approved briefs and claim tables, Review = auto red flags + 30-item QA + internal/funder scores + APPROVE/REVISE/STOP, Approval package) · Pipeline (v4 columns, URGENT/SOON, this-week list, CSV, .ics) · Library (approved blocks, 12-month stale flag) · Commands (all 42 v4 commands) · Sources.

Data: browser localStorage key `gmpro_v1` (Dashboard has Copy backup / Restore). Rule 9: EIN, UEI, address, contacts and logins never go into AI prompts.
AI: inside a Claude artifact it calls Claude directly; on the desk it copies a ready prompt. Server-side Claude calls (API key in env) and a shared database are the next step for multi-user use.
Refresh grants weekly: `python3 refresh_grants.py && python3 build_data.py grants_raw.json grants.json`
`grants/` is the earlier directory-only version; this folder replaces it.
