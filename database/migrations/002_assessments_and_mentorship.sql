-- Migration 002: Assessments, attempts, mentorships & milestones

CREATE TABLE IF NOT EXISTS assessments (
  id VARCHAR(128) PRIMARY KEY,
  course_id VARCHAR(128),
  title VARCHAR(255) NOT NULL,
  passing_score_pct NUMERIC(5, 2) NOT NULL DEFAULT 70.00,
  questions_json TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assessment_attempts (
  id SERIAL PRIMARY KEY,
  assessment_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(128) NOT NULL,
  score_pct NUMERIC(5, 2) NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT FALSE,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_attempts_user_assessment ON assessment_attempts (user_id, assessment_id);

CREATE TABLE IF NOT EXISTS mentorships (
  id VARCHAR(128) PRIMARY KEY,
  mentee_id VARCHAR(128) NOT NULL,
  mentor_id VARCHAR(128) NOT NULL,
  goal TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mentorship_milestones (
  id VARCHAR(128) PRIMARY KEY,
  mentorship_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  due_date TIMESTAMP NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE
);
