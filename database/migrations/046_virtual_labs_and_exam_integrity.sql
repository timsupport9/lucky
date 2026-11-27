-- Migration 046: Virtual Laboratories & Examination Integrity
CREATE TABLE IF NOT EXISTS virtual_labs (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  course_id VARCHAR(64) NULL,
  title VARCHAR(255) NOT NULL,
  runtime_environment VARCHAR(64) NOT NULL DEFAULT 'sandbox-node',
  instructions TEXT NULL,
  max_score INT NOT NULL DEFAULT 100,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_virtual_labs_tenant (tenant_id),
  INDEX idx_virtual_labs_course (course_id)
);

CREATE TABLE IF NOT EXISTS lab_submissions (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  lab_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  artifact_url TEXT NULL,
  score INT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'SUBMITTED',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_lab_submissions_lab (lab_id),
  INDEX idx_lab_submissions_user (user_id),
  CONSTRAINT fk_lab_submissions_lab FOREIGN KEY (lab_id) REFERENCES virtual_labs(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS exam_integrity_sessions (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(64) NOT NULL DEFAULT 'default',
  assessment_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  flag_count INT NOT NULL DEFAULT 0,
  flags_json JSON NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'IN_PROGRESS',
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  INDEX idx_exam_integrity_assessment (assessment_id),
  INDEX idx_exam_integrity_user (user_id)
);
