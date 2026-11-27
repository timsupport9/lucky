-- Migration 010: Study groups, group posts & session recaps

CREATE TABLE IF NOT EXISTS study_groups (
  id VARCHAR(128) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  topic VARCHAR(255) NOT NULL DEFAULT 'General Study',
  owner_id VARCHAR(128) NOT NULL,
  max_members INT NOT NULL DEFAULT 30,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS study_group_posts (
  id VARCHAR(128) PRIMARY KEY,
  group_id VARCHAR(128) NOT NULL,
  author_id VARCHAR(128) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_sg_posts_group_created ON study_group_posts (group_id, created_at);

CREATE TABLE IF NOT EXISTS session_recaps (
  id VARCHAR(128) PRIMARY KEY,
  session_id VARCHAR(128) NOT NULL,
  author_id VARCHAR(128) NOT NULL,
  summary TEXT NOT NULL,
  action_items_json TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_session_recaps_session ON session_recaps (session_id);
