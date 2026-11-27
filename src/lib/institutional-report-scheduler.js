'use strict';

const crypto = require('crypto');
const { ValidationError, NotFoundError } = require('./errors');

class InstitutionalReportScheduler {
  constructor() {
    this.schedules = new Map();
    this.deliveries = [];
  }

  createSchedule({
    institutionId,
    reportName,
    cadence = 'weekly',
    format = 'csv',
    recipients = [],
    filters = {},
    dataset = []
  }) {
    if (!institutionId || !reportName) {
      throw new ValidationError('institutionId and reportName are required');
    }
    const id = `rep_sched_${crypto.randomBytes(8).toString('hex')}`;
    const schedule = {
      id,
      institutionId: String(institutionId),
      reportName: String(reportName),
      cadence: String(cadence),
      format: ['csv', 'json'].includes(String(format).toLowerCase()) ? String(format).toLowerCase() : 'csv',
      recipients: Array.isArray(recipients) ? recipients : [],
      filters: filters && typeof filters === 'object' ? filters : {},
      dataset: Array.isArray(dataset) ? dataset : [],
      active: true,
      lastRunAt: null,
      createdAt: new Date().toISOString()
    };
    this.schedules.set(id, schedule);
    return schedule;
  }

  renderArtifact(schedule, rows = null) {
    const dataRows = Array.isArray(rows) ? rows : schedule.dataset;
    if (schedule.format === 'json') {
      return JSON.stringify(
        {
          scheduleId: schedule.id,
          institutionId: schedule.institutionId,
          reportName: schedule.reportName,
          generatedAt: new Date().toISOString(),
          rowCount: dataRows.length,
          rows: dataRows
        },
        null,
        2
      );
    }

    if (!dataRows || dataRows.length === 0) {
      return 'id,status,generated_at\n';
    }
    const headers = Object.keys(dataRows[0]);
    const escapeCsv = (val) => {
      const s = val == null ? '' : String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [
      headers.map(escapeCsv).join(','),
      ...dataRows.map((row) => headers.map((h) => escapeCsv(row[h])).join(','))
    ];
    return `${lines.join('\n')}\n`;
  }

  runScheduleNow(scheduleId, { overrideRows = null } = {}) {
    const schedule = this.schedules.get(String(scheduleId));
    if (!schedule) throw new NotFoundError('Scheduled report not found');

    const rows = Array.isArray(overrideRows) ? overrideRows : schedule.dataset;
    const content = this.renderArtifact(schedule, rows);
    const checksum = crypto.createHash('sha256').update(content).digest('hex');
    const nowIso = new Date().toISOString();
    schedule.lastRunAt = nowIso;

    const delivery = {
      id: `rep_dlv_${crypto.randomBytes(8).toString('hex')}`,
      scheduleId: schedule.id,
      institutionId: schedule.institutionId,
      reportName: schedule.reportName,
      format: schedule.format,
      recipients: schedule.recipients,
      rowCount: rows.length,
      checksum,
      content,
      deliveredAt: nowIso
    };
    this.deliveries.push(delivery);
    return delivery;
  }

  listSchedulesForInstitution(institutionId) {
    return Array.from(this.schedules.values()).filter(
      (s) => String(s.institutionId) === String(institutionId)
    );
  }

  listDeliveriesForInstitution(institutionId) {
    return this.deliveries.filter((d) => String(d.institutionId) === String(institutionId));
  }
}

const institutionalReportScheduler = new InstitutionalReportScheduler();

module.exports = {
  InstitutionalReportScheduler,
  institutionalReportScheduler
};
