-- Migration 008: Learning paths, path steps & learner step completions

CREATE TABLE IF NOT EXISTS learning_paths (
  id VARCHAR(128) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(128) NOT NULL DEFAULT 'General',
  created_by VARCHAR(128),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS learning_path_steps (
  id VARCHAR(128) PRIMARY KEY,
  path_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  duration_hours NUMERIC(5, 2) NOT NULL DEFAULT 1.0,
  step_order INT NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_lp_steps_path_order ON learning_path_steps (path_id, step_order);

CREATE TABLE IF NOT EXISTS learning_path_completions (
  user_id VARCHAR(128) NOT NULL,
  path_id VARCHAR(128) NOT NULL,
  step_id VARCHAR(128) NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, path_id, step_id)
);
