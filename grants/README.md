# Grant Machine (directory, clients, fit score, Match Report)

Preview only. Not linked into the live desk yet.

- `index.html` + `grants.json` + `meta.json`: the filterable directory page.
- `refresh_grants.py`: pulls every open and forecasted grant from the free Grants.gov API (search2 + fetchOpportunity). Writes `grants_raw.json`.
- `build_data.py grants_raw.json grants.json`: cleans the data, drops closed grants, adds deadline type and fit scores for GRBH, Saying No to Drugs, and DigiVault.

Refresh: `python3 refresh_grants.py && python3 build_data.py grants_raw.json grants.json`
Run weekly (cron on the server, or by hand). Grants.gov blocks browser calls from other sites (no CORS), so the refresh must run server-side.
