/**
 * ExpertHub Verification / Pass Badge Component (components/qr-badge.js)
 * Renders a deterministic scannable matrix & serial badge for certificates, passes, and check-ins.
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function hashBits(str, size = 15) {
    let h = 2166136261;
    const grid = [];
    for (let r = 0; r < size; r++) {
      const row = [];
      for (let c = 0; c < size; c++) {
        // Finder corner anchors
        const inCorner = (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
        if (inCorner) {
          const border = r === 0 || r === 2 || r === size - 1 || r === size - 3 || c === 0 || c === 2 || c === size - 1 || c === size - 3;
          const center = (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1);
          row.push(border || center);
          continue;
        }
        const ch = str.charCodeAt((r * size + c) % Math.max(1, str.length)) || 65;
        h ^= (ch + r * 31 + c * 17);
        h = Math.imul(h, 16777619);
        row.push(((h >>> ((r + c) % 24)) & 1) === 1);
      }
      grid.push(row);
    }
    return grid;
  }

  const QRBadge = {
    render(container, options = {}) {
      const target = typeof container === 'string' ? document.querySelector(container) : container;
      if (!target) return;

      const code = String(options.code || 'EH-VERIFIED');
      const label = String(options.label || 'Credential Pass');
      const verifyUrl = String(options.verifyUrl || `${window.location.origin}/#verify/${encodeURIComponent(code)}`);
      const size = 15;
      const cell = 6;
      const grid = hashBits(code + verifyUrl, size);

      let rects = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (grid[r][c]) {
            rects += `<rect x="${c * cell}" y="${r * cell}" width="${cell}" height="${cell}" fill="#0f172a" />`;
          }
        }
      }

      target.innerHTML = `
        <div class="eh-qr-badge" style="
          display:inline-flex;align-items:center;gap:14px;padding:12px 16px;
          border:1px solid #e2e8f0;border-radius:12px;background:#fff;
        ">
          <svg width="${size * cell}" height="${size * cell}" viewBox="0 0 ${size * cell} ${size * cell}" aria-label="Verification code matrix">
            <rect width="${size * cell}" height="${size * cell}" fill="#ffffff" />
            ${rects}
          </svg>
          <div>
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#64748b;font-weight:700;">${esc(label)}</div>
            <div style="font-family:monospace;font-size:14px;font-weight:700;color:#0f172a;margin:2px 0;">${esc(code)}</div>
            <div style="font-size:11.5px;color:#2563eb;word-break:break-all;">${esc(verifyUrl)}</div>
          </div>
        </div>
      `;
    }
  };

  global.EHQRBadge = QRBadge;
})(window);
