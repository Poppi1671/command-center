-- 12/08/2026: AI image runs from the Studio. One row per paid call, so spend is visible and the daily limit can be enforced.
CREATE TABLE IF NOT EXISTS cs_ai_runs (
  id {PK},
  workspace_id {BIG} NOT NULL,
  asset_id {BIG} NULL,
  user_id {BIG} NULL,
  actor {VC} NOT NULL,
  model {VC} NOT NULL DEFAULT '',
  quality {VC} NOT NULL DEFAULT '',
  usd_est {VC} NOT NULL DEFAULT '0',
  file_id {BIG} NULL,
  ok INTEGER NOT NULL DEFAULT 1,
  at {BIG} NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_ai_runs_at ON cs_ai_runs (at)
