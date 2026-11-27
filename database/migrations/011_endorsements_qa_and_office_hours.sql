-- Migration 011: Endorsements, course Q&A & live office hours

CREATE TABLE IF NOT EXISTS skill_endorsements (
  id VARCHAR(128) PRIMARY KEY,
  endorser_id VARCHAR(128) NOT NULL,
  recipient_id VARCHAR(128) NOT NULL,
  skill VARCHAR(128) NOT NULL,
  comment TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_endorsements_recipient ON skill_endorsements (recipient_id, skill);

CREATE TABLE IF NOT EXISTS course_questions (
  id VARCHAR(128) PRIMARY KEY,
  course_id VARCHAR(128) NOT NULL,
  author_id VARCHAR(128) NOT NULL,
  question TEXT NOT NULL,
  upvotes INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_course_questions_course ON course_questions (course_id, created_at);

CREATE TABLE IF NOT EXISTS office_hours_sessions (
  id VARCHAR(128) PRIMARY KEY,
  host_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  starts_at TIMESTAMP NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
