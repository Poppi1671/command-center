-- Phase 4 (12/08/2026): Visual Production & Continuity.
-- cs_refs: what must stay the same across every image and video (people, garments, products, logos, settings, styles), with a real reference photo.
-- cs_asset_refs: which references a visual piece must match (one row per pair; the code never adds a pair twice). cs_checks: continuity checks a manager ran on a piece version.

CREATE TABLE IF NOT EXISTS cs_refs (
  id {PK},
  workspace_id {BIG} NOT NULL,
  kind {VC} NOT NULL,
  name {VC} NOT NULL,
  locked {TXT},
  avoid {TXT},
  file_id {BIG} NULL,
  status {VC} NOT NULL DEFAULT 'active',
  created_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES cs_files(id) ON DELETE SET NULL
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_refs_ws ON cs_refs (workspace_id, status);

CREATE TABLE IF NOT EXISTS cs_asset_refs (
  id {PK},
  asset_id {BIG} NOT NULL,
  ref_id {BIG} NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES cs_assets(id) ON DELETE CASCADE,
  FOREIGN KEY (ref_id) REFERENCES cs_refs(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_asset_refs_u ON cs_asset_refs (asset_id, ref_id);

CREATE TABLE IF NOT EXISTS cs_checks (
  id {PK},
  asset_id {BIG} NOT NULL,
  version INTEGER NOT NULL,
  items {TXT},
  passed INTEGER NOT NULL DEFAULT 0,
  user_id {BIG} NULL,
  actor {VC} NOT NULL,
  at {BIG} NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES cs_assets(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_checks_a ON cs_checks (asset_id, version)
