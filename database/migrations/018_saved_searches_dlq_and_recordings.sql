-- Migration 018: Saved search presets, webhook DLQ & session recordings

CREATE TABLE IF NOT EXISTS saved_search_presets (
  id VARCHAR(128) PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  label VARCHAR(128) NOT NULL,
  query_text VARCHAR(255),
  filters_json TEXT NOT NULL,
  notify_on_match BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_saved_searches_user ON saved_search_presets (user_id);

CREATE TABLE IF NOT EXISTS webhook_dlq (
  id VARCHAR(128) PRIMARY KEY,
  target_url TEXT NOT NULL,
  event_type VARCHAR(128) NOT NULL,
  payload_json TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 1,
  last_error TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'retrying',
  failed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS session_recordings (
  id VARCHAR(128) PRIMARY KEY,
  session_id VARCHAR(128) NOT NULL,
  uploaded_by VARCHAR(128) NOT NULL,
  playback_url TEXT NOT NULL,
  duration_seconds INT NOT NULL DEFAULT 60,
  transcript_summary TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_recordings_session ON session_recordings (session_id);
