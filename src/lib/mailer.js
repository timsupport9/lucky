'use strict';

const logger = require('./logger');

const TEMPLATES = {
  booking_confirmed: ({ userName, expertName, scheduledAt, roomUrl }) => ({
    subject: `Consultation Confirmed with ${expertName}`,
    html: `<p>Hi ${userName},</p><p>Your consultation with <strong>${expertName}</strong> is confirmed for <strong>${scheduledAt}</strong>.</p><p><a href="${roomUrl}">Join Consultation Room</a></p>`
  }),
  password_reset: ({ userName, resetUrl, expiresMinutes = 30 }) => ({
    subject: 'ExpertHub Password Reset Request',
    html: `<p>Hi ${userName || 'there'},</p><p>Use the link below to reset your password (valid for ${expiresMinutes} minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`
  }),
  payment_receipt: ({ userName, reference, amount, currency, itemTitle }) => ({
    subject: `Receipt ${reference} — ExpertHub`,
    html: `<p>Hi ${userName},</p><p>Thank you for your payment of <strong>${currency} ${amount}</strong> for <strong>${itemTitle}</strong>.</p><p>Reference: <code>${reference}</code></p>`
  }),
  institution_invite: ({ institutionName, inviteUrl }) => ({
    subject: `You're invited to join ${institutionName} on ExpertHub`,
    html: `<p>You have been invited to join <strong>${institutionName}</strong>.</p><p><a href="${inviteUrl}">Accept Invitation</a></p>`
  })
};

class MailerService {
  constructor() {
    this.outbox = []; // Keeps recent emails in memory for dev/test inspection
  }

  renderTemplate(templateName, data = {}) {
    const fn = TEMPLATES[templateName];
    if (!fn) {
      throw new Error(`Unknown email template: ${templateName}`);
    }
    return fn(data);
  }

  async send({ to, subject, html, text = '', template = null, data = {} }) {
    let finalSubject = subject;
    let finalHtml = html;

    if (template) {
      const rendered = this.renderTemplate(template, data);
      finalSubject = rendered.subject;
      finalHtml = rendered.html;
    }

    const message = {
      id: `mail_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      from: process.env.MAIL_FROM || 'no-reply@experthub.local',
      to,
      subject: finalSubject,
      html: finalHtml,
      text: text || String(finalHtml || '').replace(/<[^>]+>/g, ''),
      sentAt: new Date().toISOString()
    };

    // If nodemailer is installed and SMTP_HOST is configured, dispatch via SMTP
    if (process.env.SMTP_HOST) {
      try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: process.env.SMTP_USER
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined
        });
        await transporter.sendMail(message);
        logger.info('email_dispatched_smtp', { to, subject: finalSubject, id: message.id });
        return { delivered: true, mode: 'smtp', id: message.id };
      } catch (err) {
        logger.error('email_smtp_failed', { to, subject: finalSubject, error: err.message });
        throw err;
      }
    }

    // Dry-run / development preview mode
    this.outbox.unshift(message);
    if (this.outbox.length > 50) this.outbox.pop();
    logger.info('email_dispatched_preview', { to, subject: finalSubject, id: message.id });
    return { delivered: true, mode: 'preview', id: message.id };
  }
}

module.exports = new MailerService();
