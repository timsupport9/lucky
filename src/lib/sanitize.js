'use strict';

const ALLOWED_HTML_TAGS = new Set([
  'b', 'strong', 'i', 'em', 'u', 'p', 'br', 'ul', 'ol', 'li',
  'h2', 'h3', 'h4', 'blockquote', 'code', 'pre', 'a'
]);

function stripAllHtml(input) {
  if (input === null || input === undefined) return '';
  return String(input)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim();
}

function sanitizeRichHtml(input, maxLength = 25000) {
  if (input === null || input === undefined) return '';
  let html = String(input).slice(0, maxLength);

  // Strip dangerous blocks completely
  html = html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?>[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '');

  // Filter tags and attributes
  html = html.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (full, tagName, rawAttrs) => {
    const tag = tagName.toLowerCase();
    if (!ALLOWED_HTML_TAGS.has(tag)) {
      return '';
    }
    if (full.startsWith('</')) {
      return `</${tag}>`;
    }
    if (tag === 'a') {
      const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const href = hrefMatch ? (hrefMatch[1] || hrefMatch[2] || hrefMatch[3] || '').trim() : '';
      if (/^(https?:\/\/|mailto:)/i.test(href)) {
        const safeHref = href.replace(/"/g, '&quot;');
        return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">`;
      }
      return '<a>';
    }
    return `<${tag}>`;
  });

  return html.trim();
}

function pickAllowed(obj, allowedKeys) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
      out[key] = obj[key];
    }
  }
  return out;
}

function sanitizePayloadStrings(obj, maxFieldLen = 10000) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizePayloadStrings(item, maxFieldLen));
  }
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (typeof v === 'string') {
      // Remove null bytes and cap length
      clean[k] = v.replace(/\0/g, '').slice(0, maxFieldLen);
    } else if (v && typeof v === 'object') {
      clean[k] = sanitizePayloadStrings(v, maxFieldLen);
    } else {
      clean[k] = v;
    }
  }
  return clean;
}

module.exports = {
  stripAllHtml,
  sanitizeRichHtml,
  pickAllowed,
  sanitizePayloadStrings
};
