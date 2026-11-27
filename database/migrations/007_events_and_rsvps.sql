-- Migration 007: Events & attendee RSVPs / check-ins

CREATE TABLE IF NOT EXISTS events (
  id VARCHAR(128) PRIMARY KEY,
  host_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  starts_at TIMESTAMP NOT NULL,
  capacity INT NOT NULL DEFAULT 100,
  mode VARCHAR(32) NOT NULL DEFAULT 'online',
  status VARCHAR(32) NOT NULL DEFAULT 'published',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_events_starts_status ON events (starts_at, status);

CREATE TABLE IF NOT EXISTS event_rsvps (
  event_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'going',
  ticket_code VARCHAR(64) NOT NULL,
  checked_in_at TIMESTAMP NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (event_id, user_id)
);
