-- Phases 5, 3 (board), 7, 9 (12/08/2026): website hero experiences, Hollywood production board (scenes + shots),
-- assignments with due dates, AI product knowledge with quizzes and scores. Every workspace row carries workspace_id.

CREATE TABLE IF NOT EXISTS cs_web_heroes (
  id {PK},
  workspace_id {BIG} NOT NULL,
  campaign_id {BIG} NOT NULL,
  name {VC} NOT NULL,
  page_url {VC} NOT NULL DEFAULT '',
  headline {VC} NOT NULL DEFAULT '',
  subline {TXT},
  cta_label {VC} NOT NULL DEFAULT '',
  cta_url {VC} NOT NULL DEFAULT '',
  alt_text {TXT},
  desktop_video_id {BIG} NULL,
  mobile_video_id {BIG} NULL,
  poster_id {BIG} NULL,
  mobile_poster_id {BIG} NULL,
  status {VC} NOT NULL DEFAULT 'active',
  created_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES cs_campaigns(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_web_heroes_c ON cs_web_heroes (campaign_id, status);

CREATE TABLE IF NOT EXISTS cs_scenes (
  id {PK},
  workspace_id {BIG} NOT NULL,
  campaign_id {BIG} NOT NULL,
  num INTEGER NOT NULL DEFAULT 1,
  title {VC} NOT NULL,
  location {VC} NOT NULL DEFAULT '',
  time_of_day {VC} NOT NULL DEFAULT '',
  action {TXT},
  dialogue {TXT},
  status {VC} NOT NULL DEFAULT 'active',
  created_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY (campaign_id) REFERENCES cs_campaigns(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_scenes_c ON cs_scenes (campaign_id, status, num);

CREATE TABLE IF NOT EXISTS cs_shots (
  id {PK},
  scene_id {BIG} NOT NULL,
  workspace_id {BIG} NOT NULL,
  num INTEGER NOT NULL DEFAULT 1,
  size {VC} NOT NULL DEFAULT 'MS',
  angle {VC} NOT NULL DEFAULT '',
  movement {VC} NOT NULL DEFAULT '',
  lens {VC} NOT NULL DEFAULT '',
  duration_s INTEGER NOT NULL DEFAULT 3,
  description {TXT},
  refs {VC} NOT NULL DEFAULT '',
  asset_id {BIG} NULL,
  status {VC} NOT NULL DEFAULT 'active',
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (scene_id) REFERENCES cs_scenes(id) ON DELETE CASCADE,
  FOREIGN KEY (asset_id) REFERENCES cs_assets(id) ON DELETE SET NULL
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_shots_s ON cs_shots (scene_id, status, num);

CREATE TABLE IF NOT EXISTS cs_assignments (
  id {PK},
  asset_id {BIG} NOT NULL,
  workspace_id {BIG} NOT NULL,
  user_id {BIG} NOT NULL,
  due_date {VC} NOT NULL DEFAULT '',
  note {TXT},
  assigned_by {VC} NOT NULL DEFAULT '',
  at {BIG} NOT NULL,
  FOREIGN KEY (asset_id) REFERENCES cs_assets(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES cs_users(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_assignments_a ON cs_assignments (asset_id);
CREATE INDEX IF NOT EXISTS cs_assignments_u ON cs_assignments (user_id, due_date);

CREATE TABLE IF NOT EXISTS cs_ai_products (
  id {PK},
  name {VC} NOT NULL,
  vendor {VC} NOT NULL DEFAULT '',
  category {VC} NOT NULL DEFAULT '',
  version {VC} NOT NULL DEFAULT '',
  price_note {VC} NOT NULL DEFAULT '',
  source_url {VC} NOT NULL DEFAULT '',
  verified_on {VC} NOT NULL DEFAULT '',
  notes {TXT},
  status {VC} NOT NULL DEFAULT 'active',
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL
){ENGINE};

CREATE TABLE IF NOT EXISTS cs_quizzes (
  id {PK},
  product_id {BIG} NULL,
  title {VC} NOT NULL,
  questions {TXT},
  pass_pct INTEGER NOT NULL DEFAULT 80,
  status {VC} NOT NULL DEFAULT 'active',
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (product_id) REFERENCES cs_ai_products(id) ON DELETE SET NULL
){ENGINE};

CREATE TABLE IF NOT EXISTS cs_attempts (
  id {PK},
  quiz_id {BIG} NOT NULL,
  user_id {BIG} NULL,
  actor {VC} NOT NULL,
  score_pct INTEGER NOT NULL,
  passed INTEGER NOT NULL,
  answers {TXT},
  at {BIG} NOT NULL,
  FOREIGN KEY (quiz_id) REFERENCES cs_quizzes(id) ON DELETE CASCADE
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_attempts_q ON cs_attempts (quiz_id, at)
