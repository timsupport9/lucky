-- Migration 017: Mentorship session checklists, user streaks & course reviews

CREATE TABLE IF NOT EXISTS mentorship_sessions (
  id VARCHAR(128) PRIMARY KEY,
  mentor_id VARCHAR(128) NOT NULL,
  mentee_id VARCHAR(128) NOT NULL,
  topic VARCHAR(255) NOT NULL,
  scheduled_at TIMESTAMP NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'scheduled',
  checklist_json TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_streaks (
  user_id VARCHAR(128) PRIMARY KEY,
  current_streak_days INT NOT NULL DEFAULT 0,
  longest_streak_days INT NOT NULL DEFAULT 0,
  last_active_date VARCHAR(16),
  points INT NOT NULL DEFAULT 0,
  badges_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS course_reviews (
  id VARCHAR(128) PRIMARY KEY,
  course_id VARCHAR(128) NOT NULL,
  author_id VARCHAR(128) NOT NULL,
  rating NUMERIC(3, 2) NOT NULL,
  comment TEXT NOT NULL,
  reply_json TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_course_reviews_course ON course_reviews (course_id, created_at);
