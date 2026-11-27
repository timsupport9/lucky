-- Migration 020: Package 2 — WebRTC Room Sessions, Collaborative Whiteboards, AI Transcripts, Rich Assessments & Verifiable Credentials

CREATE TABLE IF NOT EXISTS live_room_sessions (
  id VARCHAR(128) PRIMARY KEY,
  consultation_id VARCHAR(128) NOT NULL,
  room_name VARCHAR(160) NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'livekit',
  host_id VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'scheduled',
  started_at TIMESTAMP NULL,
  ended_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_live_rooms_consultation ON live_room_sessions (consultation_id);

CREATE TABLE IF NOT EXISTS session_whiteboard_snapshots (
  id VARCHAR(128) PRIMARY KEY,
  room_id VARCHAR(128) NOT NULL,
  revision INT NOT NULL DEFAULT 1,
  elements_json TEXT NOT NULL,
  shared_notes_md TEXT,
  updated_by VARCHAR(128) NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_whiteboard_room ON session_whiteboard_snapshots (room_id);

CREATE TABLE IF NOT EXISTS session_transcript_segments (
  id VARCHAR(128) PRIMARY KEY,
  room_id VARCHAR(128) NOT NULL,
  speaker_id VARCHAR(128) NOT NULL,
  speaker_name VARCHAR(160),
  start_offset_sec INT NOT NULL DEFAULT 0,
  end_offset_sec INT NOT NULL DEFAULT 0,
  text_content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_transcript_room ON session_transcript_segments (room_id);

CREATE TABLE IF NOT EXISTS rich_assessment_submissions (
  id VARCHAR(128) PRIMARY KEY,
  assessment_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(128) NOT NULL,
  attempt_number INT NOT NULL DEFAULT 1,
  answers_json TEXT NOT NULL,
  rubric_scores_json TEXT,
  auto_score DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  final_score DECIMAL(6,2),
  status VARCHAR(32) NOT NULL DEFAULT 'submitted',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  graded_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_rich_submissions_assessment ON rich_assessment_submissions (assessment_id);

CREATE TABLE IF NOT EXISTS verifiable_credentials (
  id VARCHAR(128) PRIMARY KEY,
  credential_hash VARCHAR(128) NOT NULL UNIQUE,
  user_id VARCHAR(128) NOT NULL,
  issuer_id VARCHAR(128) NOT NULL,
  course_or_programme_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  badge_json TEXT NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revocation_reason VARCHAR(255) NULL,
  issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMP NULL
);
CREATE INDEX IF NOT EXISTS idx_verifiable_creds_user ON verifiable_credentials (user_id);
