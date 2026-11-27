-- Migration 013: Assignments, rubrics & learner submissions

CREATE TABLE IF NOT EXISTS assignments (
  id VARCHAR(128) PRIMARY KEY,
  course_id VARCHAR(128) NOT NULL DEFAULT 'general',
  title VARCHAR(255) NOT NULL,
  max_points INT NOT NULL DEFAULT 100,
  rubric_json TEXT NOT NULL,
  created_by VARCHAR(128) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assignment_submissions (
  id VARCHAR(128) PRIMARY KEY,
  assignment_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(128) NOT NULL,
  content TEXT,
  artifact_url TEXT,
  score NUMERIC(8, 2) NULL,
  feedback TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'submitted',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  graded_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_asg_sub_assignment_user ON assignment_submissions (assignment_id, user_id);
