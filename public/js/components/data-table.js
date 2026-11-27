/**
 * ExpertHub Interactive Data Table (components/data-table.js)
 * Supports multi-column sorting, client-side pagination, row selection,
 * bulk actions, and one-click CSV export.
 */
(function (global) {
  'use strict';

  function esc(val) {
    return String(val === null || val === undefined ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class DataTable {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.columns = options.columns || [];
      this.rows = options.rows || [];
      this.pageSize = options.pageSize || 10;
      this.currentPage = 1;
      this.sortKey = options.defaultSortKey || null;
      this.sortDir = options.defaultSortDir || 'asc';
      this.selectable = Boolean(options.selectable);
      this.rowKey = options.rowKey || 'id';
      this.selectedIds = new Set();
      this.exportFilename = options.exportFilename || 'experthub-export.csv';
      this.emptyOptions = options.emptyOptions || {};
      this.bulkActions = options.bulkActions || [];
    }

    setData(rows) {
      this.rows = Array.isArray(rows) ? rows : [];
      this.currentPage = 1;
      this.selectedIds.clear();
      this.render();
    }

    _getSortedRows() {
      if (!this.sortKey) return this.rows.slice();
      const dir = this.sortDir === 'desc' ? -1 : 1;
      const key = this.sortKey;
      return this.rows.slice().sort((a, b) => {
        const va = a[key];
        const vb = b[key];
        if (va === vb) return 0;
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        if (typeof va === 'number' && typeof vb === 'number') {
          return (va - vb) * dir;
        }
        return String(va).localeCompare(String(vb), undefined, { numeric: true }) * dir;
      });
    }

    exportCSV() {
      const exportCols = this.columns.filter((c) => c.exportable !== false && c.key);
      const header = exportCols.map((c) => `"${String(c.label || c.key).replace(/"/g, '""')}"`).join(',');
      const lines = this._getSortedRows().map((row) =>
        exportCols
          .map((c) => {
            const raw = typeof c.exportValue === 'function' ? c.exportValue(row) : row[c.key];
            return `"${String(raw === null || raw === undefined ? '' : raw).replace(/"/g, '""')}"`;
          })
          .join(',')
      );
      const csv = [header].concat(lines).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = this.exportFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }

    render() {
      if (!this.container) return;

      if (this.rows.length === 0) {
        if (global.EHEmptyState) {
          global.EHEmptyState.mount(this.container, this.emptyOptions);
        } else {
          this.container.innerHTML = '<p>No records found.</p>';
        }
        return;
      }

      const sorted = this._getSortedRows();
      const totalPages = Math.max(1, Math.ceil(sorted.length / this.pageSize));
      if (this.currentPage > totalPages) this.currentPage = totalPages;

      const start = (this.currentPage - 1) * this.pageSize;
      const pageRows = sorted.slice(start, start + this.pageSize);

      const bulkBarHtml =
        this.selectable && this.selectedIds.size > 0
          ? `<div style="display:flex;align-items:center;gap:10px;padding:8px 12px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;margin-bottom:10px;">
              <strong style="font-size:13px;">${this.selectedIds.size} selected</strong>
              ${this.bulkActions
                .map(
                  (act, idx) =>
                    `<button type="button" data-bulk-idx="${idx}" style="padding:5px 10px;border-radius:6px;border:1px solid #93c5fd;background:#fff;cursor:pointer;font-size:12px;font-weight:600;">${esc(act.label)}</button>`
                )
                .join('')}
            </div>`
          : '';

      const thSelect = this.selectable
        ? `<th style="width:36px;padding:10px;"><input type="checkbox" class="eh-dt-select-all" aria-label="Select all rows" /></th>`
        : '';

      const thCols = this.columns
        .map((col) => {
          const sortable = col.sortable !== false && col.key;
          const arrow =
            this.sortKey === col.key ? (this.sortDir === 'asc' ? ' ▲' : ' ▼') : '';
          return `<th data-sort-key="${sortable ? esc(col.key) : ''}" style="
            padding:10px 12px;text-align:${col.align || 'left'};font-size:12px;text-transform:uppercase;
            letter-spacing:.04em;border-bottom:1px solid var(--eh-border, #e2e8f0);
            cursor:${sortable ? 'pointer' : 'default'};user-select:none;
          ">${esc(col.label || col.key)}${arrow}</th>`;
        })
        .join('');

      const bodyHtml = pageRows
        .map((row) => {
          const id = String(row[this.rowKey]);
          const checked = this.selectedIds.has(id) ? 'checked' : '';
          const tdSelect = this.selectable
            ? `<td style="padding:10px;"><input type="checkbox" class="eh-dt-row-check" data-row-id="${esc(id)}" ${checked} /></td>`
            : '';
          const tds = this.columns
            .map((col) => {
              const content =
                typeof col.render === 'function' ? col.render(row[col.key], row) : esc(row[col.key]);
              return `<td style="padding:10px 12px;text-align:${col.align || 'left'};border-bottom:1px solid var(--eh-border, #f1f5f9);font-size:13.5px;">${content}</td>`;
            })
            .join('');
          return `<tr>${tdSelect}${tds}</tr>`;
        })
        .join('');

      this.container.innerHTML = `
        <div class="eh-datatable-wrapper">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:10px;flex-wrap:wrap;">
            <span style="font-size:13px;opacity:.75;">Showing ${start + 1}–${Math.min(start + this.pageSize, sorted.length)} of ${sorted.length}</span>
            <button type="button" class="eh-dt-export-btn" style="padding:6px 12px;border-radius:6px;border:1px solid var(--eh-border, #cbd5e1);background:transparent;cursor:pointer;font-size:12.5px;">Export CSV</button>
          </div>
          ${bulkBarHtml}
          <div style="overflow-x:auto;border:1px solid var(--eh-border, #e2e8f0);border-radius:10px;">
            <table style="width:100%;border-collapse:collapse;">
              <thead><tr>${thSelect}${thCols}</tr></thead>
              <tbody>${bodyHtml}</tbody>
            </table>
          </div>
          <div style="display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:12px;">
            <button type="button" class="eh-dt-prev" ${this.currentPage <= 1 ? 'disabled' : ''} style="padding:6px 12px;border-radius:6px;border:1px solid #cbd5e1;cursor:pointer;">Prev</button>
            <span style="font-size:13px;">Page ${this.currentPage} of ${totalPages}</span>
            <button type="button" class="eh-dt-next" ${this.currentPage >= totalPages ? 'disabled' : ''} style="padding:6px 12px;border-radius:6px;border:1px solid #cbd5e1;cursor:pointer;">Next</button>
          </div>
        </div>
      `;

      // Bind sort headers
      this.container.querySelectorAll('th[data-sort-key]').forEach((th) => {
        const key = th.dataset.sortKey;
        if (!key) return;
        th.addEventListener('click', () => {
          if (this.sortKey === key) {
            this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
          } else {
            this.sortKey = key;
            this.sortDir = 'asc';
          }
          this.render();
        });
      });

      // Bind pagination & export
      const prevBtn = this.container.querySelector('.eh-dt-prev');
      const nextBtn = this.container.querySelector('.eh-dt-next');
      const expBtn = this.container.querySelector('.eh-dt-export-btn');
      if (prevBtn) prevBtn.addEventListener('click', () => { this.currentPage--; this.render(); });
      if (nextBtn) nextBtn.addEventListener('click', () => { this.currentPage++; this.render(); });
      if (expBtn) expBtn.addEventListener('click', () => this.exportCSV());

      // Bind selection checkboxes
      const selectAll = this.container.querySelector('.eh-dt-select-all');
      if (selectAll) {
        selectAll.checked = pageRows.length > 0 && pageRows.every((r) => this.selectedIds.has(String(r[this.rowKey])));
        selectAll.addEventListener('change', (e) => {
          pageRows.forEach((r) => {
            const id = String(r[this.rowKey]);
            if (e.target.checked) this.selectedIds.add(id);
            else this.selectedIds.delete(id);
          });
          this.render();
        });
      }

      this.container.querySelectorAll('.eh-dt-row-check').forEach((cb) => {
        cb.addEventListener('change', (e) => {
          const id = e.target.dataset.rowId;
          if (e.target.checked) this.selectedIds.add(id);
          else this.selectedIds.delete(id);
          this.render();
        });
      });

      this.container.querySelectorAll('[data-bulk-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const action = this.bulkActions[Number(btn.dataset.bulkIdx)];
          if (action && typeof action.onClick === 'function') {
            action.onClick(Array.from(this.selectedIds));
          }
        });
      });
    }
  }

  global.EHDataTable = DataTable;
})(window);
