-- Migration 014: Surveys, NPS responses & user bookmarks

CREATE TABLE IF NOT EXISTS surveys (
  id VARCHAR(128) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  scale_max INT NOT NULL DEFAULT 10,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS survey_responses (
  id SERIAL PRIMARY KEY,
  survey_id VARCHAR(128) NOT NULL,
  respondent_id VARCHAR(128) NOT NULL,
  score INT NOT NULL,
  comment TEXT,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey ON survey_responses (survey_id);

CREATE TABLE IF NOT EXISTS bookmarks (
  id VARCHAR(128) PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  target_type VARCHAR(64) NOT NULL,
  target_id VARCHAR(128) NOT NULL,
  tags_json TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks (user_id, created_at);
