'use strict';

const crypto = require('crypto');

class NotificationDispatcher {
  constructor() {
    this.queue = [];
    this.sent = [];
  }

  enqueue({ userId, channel = 'in_app', title, body, metadata = {} }) {
    const allowedChannels = ['in_app', 'email', 'sms', 'push'];
    const ch = allowedChannels.includes(String(channel || '').toLowerCase())
      ? String(channel).toLowerCase()
      : 'in_app';

    const item = {
      id: `ntf_${crypto.randomBytes(5).toString('hex')}`,
      userId: String(userId),
      channel: ch,
      title: String(title || 'Notification').trim(),
      body: String(body || '').trim(),
      metadata,
      status: 'queued',
      createdAt: new Date().toISOString()
    };
    this.queue.push(item);
    return item;
  }

  flush(limit = 50) {
    const batch = this.queue.splice(0, Math.max(1, Number(limit) || 50));
    const now = new Date().toISOString();
    for (const item of batch) {
      item.status = 'sent';
      item.sentAt = now;
      this.sent.push(item);
    }
    return { flushedCount: batch.length, remainingCount: this.queue.length, items: batch };
  }
}

module.exports = { NotificationDispatcher, notificationDispatcher: new NotificationDispatcher() };
