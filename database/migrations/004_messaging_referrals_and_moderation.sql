-- Migration 004: Direct messages, support tickets, referrals, course progress & moderation flags

CREATE TABLE IF NOT EXISTS direct_messages (
  id VARCHAR(128) PRIMARY KEY,
  thread_id VARCHAR(128) NOT NULL,
  sender_id VARCHAR(128) NOT NULL,
  recipient_id VARCHAR(128) NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_dm_thread_created ON direct_messages (thread_id, created_at);

CREATE TABLE IF NOT EXISTS support_tickets (
  id VARCHAR(128) PRIMARY KEY,
  user_id VARCHAR(128) NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'general',
  priority VARCHAR(32) NOT NULL DEFAULT 'normal',
  subject VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'open',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user_status ON support_tickets (user_id, status);

CREATE TABLE IF NOT EXISTS referral_redemptions (
  id VARCHAR(128) PRIMARY KEY,
  code VARCHAR(64) NOT NULL,
  referrer_id VARCHAR(128) NOT NULL,
  referred_user_id VARCHAR(128) NOT NULL,
  reward_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(8) NOT NULL DEFAULT 'KES',
  status VARCHAR(32) NOT NULL DEFAULT 'credited',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS lesson_completions (
  user_id VARCHAR(128) NOT NULL,
  course_id VARCHAR(128) NOT NULL,
  lesson_id VARCHAR(128) NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, course_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS moderation_flags (
  id VARCHAR(128) PRIMARY KEY,
  reporter_id VARCHAR(128) NOT NULL,
  target_type VARCHAR(64) NOT NULL,
  target_id VARCHAR(128) NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  resolution_note TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_moderation_flags_status ON moderation_flags (status, created_at);
