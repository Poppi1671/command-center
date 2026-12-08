-- Phase 2 (12/08/2026): campaigns, creative assets with versions and approvals, reusable prompt library, real results.
-- Every row carries workspace_id; access is checked in lib/ws.php before any read or write.

CREATE TABLE IF NOT EXISTS cs_campaigns (
  id {PK},
  workspace_id {BIG} NOT NULL,
  name {VC} NOT NULL,
  goal {TXT},
  audience {TXT},
  offer {TXT},
  channels {VC} NOT NULL DEFAULT '',
  budget_cents {BIG} NOT NULL DEFAULT 0,
  start_date {VC} NOT NULL DEFAULT '',
  end_date {VC} NOT NULL DEFAULT '',
  success_metric {VC} NOT NULL DEFAULT '',
  status {VC} NOT NULL DEFAULT 'planning',
  created_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES cs_users(id) ON DELETE SET NULL
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_campaigns_ws ON cs_campaigns (workspace_id, status);

CREATE TABLE IF NOT EXISTS cs_assets (
  id {PK},
  workspace_id {BIG} NOT NULL,
  campaign_id {BIG} NULL,
  kind {VC} NOT NULL,
  channel {VC} NOT NULL DEFAULT '',
  title {VC} NOT NULL,
  body {TXT},
  file_id {BIG} NULL,
  status {VC} NOT NULL DEFAULT 'draft',
  version INTEGER NOT NULL DEFAULT 1,
  created_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES cs_campaigns(id) ON DELETE SET NULL,
  FOREIGN KEY (file_id) REFERENCES cs_files(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES cs_users(id) ON DELETE SET NULL
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_assets_ws ON cs_assets (workspace_id, status);

CREATE TABLE IF NOT EXISTS cs_asset_versions (
  id {PK},
  asset_id {BIG} NOT NULL,
  version INTEGER NOT NULL,
  title {VC} NOT NULL,
  body {TXT},
  file_id {BIG} NULL,
  saved_by {BIG} NULL,
  saved_at {BIG} NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES cs_assets(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_asset_versions_a ON cs_asset_versions (asset_id, version);

CREATE TABLE IF NOT EXISTS cs_reviews (
  id {PK},
  asset_id {BIG} NOT NULL,
  version INTEGER NOT NULL,
  decision {VC} NOT NULL,
  note {TXT},
  user_id {BIG} NULL,
  actor {VC} NOT NULL,
  at {BIG} NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES cs_assets(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_reviews_a ON cs_reviews (asset_id, at);

CREATE TABLE IF NOT EXISTS cs_library (
  id {PK},
  workspace_id {BIG} NULL,
  category {VC} NOT NULL,
  title {VC} NOT NULL,
  body {TXT},
  tags {VC} NOT NULL DEFAULT '',
  uses INTEGER NOT NULL DEFAULT 0,
  status {VC} NOT NULL DEFAULT 'active',
  created_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_library_ws ON cs_library (workspace_id, category);

CREATE TABLE IF NOT EXISTS cs_results (
  id {PK},
  campaign_id {BIG} NOT NULL,
  workspace_id {BIG} NOT NULL,
  day {VC} NOT NULL,
  channel {VC} NOT NULL DEFAULT '',
  spend_cents {BIG} NOT NULL DEFAULT 0,
  impressions {BIG} NOT NULL DEFAULT 0,
  clicks {BIG} NOT NULL DEFAULT 0,
  orders {BIG} NOT NULL DEFAULT 0,
  revenue_cents {BIG} NOT NULL DEFAULT 0,
  source {VC} NOT NULL DEFAULT '',
  note {TXT},
  added_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  FOREIGN KEY (campaign_id) REFERENCES cs_campaigns(id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_results_c ON cs_results (campaign_id, day)
