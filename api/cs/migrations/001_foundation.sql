-- Phase 1 foundation: people, sessions, income streams, workspaces, memberships, audit, files.
-- Every row that belongs to a business or client carries workspace_id. Access is checked in lib/ws.php.

CREATE TABLE IF NOT EXISTS cs_users (
  id {PK},
  username {VC} NOT NULL UNIQUE,
  display_name {VC} NOT NULL,
  pass_hash {VC} NOT NULL,
  is_owner INTEGER NOT NULL DEFAULT 0,
  status {VC} NOT NULL DEFAULT 'active',
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until {BIG} NOT NULL DEFAULT 0,
  last_login {BIG} NOT NULL DEFAULT 0,
  created_at {BIG} NOT NULL
){ENGINE};

CREATE TABLE IF NOT EXISTS cs_sessions (
  token_hash {VC} NOT NULL PRIMARY KEY,
  user_id {BIG} NOT NULL,
  created_at {BIG} NOT NULL,
  expires_at {BIG} NOT NULL,
  ip {VC} NOT NULL DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES cs_users(id) ON DELETE CASCADE
){ENGINE};

CREATE TABLE IF NOT EXISTS cs_login_attempts (
  id {PK},
  ip {VC} NOT NULL,
  at {BIG} NOT NULL
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_login_attempts_ip ON cs_login_attempts (ip, at);

CREATE TABLE IF NOT EXISTS cs_income_streams (
  id {PK},
  name {VC} NOT NULL,
  description {TXT},
  color {VC} NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  status {VC} NOT NULL DEFAULT 'active',
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL
){ENGINE};

CREATE TABLE IF NOT EXISTS cs_workspaces (
  id {PK},
  name {VC} NOT NULL,
  slug {VC} NOT NULL UNIQUE,
  type {VC} NOT NULL,
  status {VC} NOT NULL DEFAULT 'active',
  income_stream_id {BIG} NULL,
  description {TXT},
  brand_json {TXT},
  created_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  updated_at {BIG} NOT NULL,
  FOREIGN KEY (income_stream_id) REFERENCES cs_income_streams(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES cs_users(id) ON DELETE SET NULL
){ENGINE};

CREATE TABLE IF NOT EXISTS cs_memberships (
  id {PK},
  workspace_id {BIG} NOT NULL,
  user_id {BIG} NOT NULL,
  role {VC} NOT NULL,
  created_at {BIG} NOT NULL,
  UNIQUE (workspace_id, user_id),
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES cs_users(id) ON DELETE CASCADE
){ENGINE};

CREATE TABLE IF NOT EXISTS cs_audit_log (
  id {PK},
  at {BIG} NOT NULL,
  user_id {BIG} NULL,
  actor {VC} NOT NULL,
  workspace_id {BIG} NULL,
  action {VC} NOT NULL,
  target {VC} NOT NULL DEFAULT '',
  detail {TXT},
  ip {VC} NOT NULL DEFAULT ''
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_audit_ws ON cs_audit_log (workspace_id, at);

CREATE TABLE IF NOT EXISTS cs_files (
  id {PK},
  workspace_id {BIG} NOT NULL,
  name {VC} NOT NULL,
  mime {VC} NOT NULL,
  size {BIG} NOT NULL,
  sha256 {VC} NOT NULL,
  stored_name {VC} NOT NULL,
  uploaded_by {BIG} NULL,
  created_at {BIG} NOT NULL,
  deleted_at {BIG} NULL,
  FOREIGN KEY (workspace_id) REFERENCES cs_workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by) REFERENCES cs_users(id) ON DELETE SET NULL
){ENGINE};
CREATE INDEX IF NOT EXISTS cs_files_ws ON cs_files (workspace_id, created_at)
