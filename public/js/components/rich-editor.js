/**
 * ExpertHub Sanitized Rich Text Editor (components/rich-editor.js)
 * Lightweight formatting toolbar shared across course builders, lesson notes,
 * proposals, and institutional announcements with XSS sanitization on output.
 */
(function (global) {
  'use strict';

  const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'H3', 'H4', 'P', 'BR', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'CODE', 'PRE', 'A']);

  function sanitizeHtml(dirtyHtml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${dirtyHtml || ''}</div>`, 'text/html');
    const root = doc.body.firstChild;

    function walk(node) {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          if (!ALLOWED_TAGS.has(child.tagName)) {
            const text = doc.createTextNode(child.textContent || '');
            node.replaceChild(text, child);
            return;
          }
          // Strip dangerous attributes
          Array.from(child.attributes).forEach((attr) => {
            if (child.tagName === 'A' && attr.name === 'href') {
              const val = attr.value.trim().toLowerCase();
              if (!val.startsWith('http://') && !val.startsWith('https://') && !val.startsWith('mailto:')) {
                child.removeAttribute('href');
              } else {
                child.setAttribute('rel', 'noopener noreferrer');
                child.setAttribute('target', '_blank');
              }
            } else {
              child.removeAttribute(attr.name);
            }
          });
          walk(child);
        }
      });
    }

    walk(root);
    return root.innerHTML;
  }

  class RichEditor {
    constructor(container, options = {}) {
      this.container = typeof container === 'string' ? document.querySelector(container) : container;
      this.placeholder = options.placeholder || 'Write your content here...';
      this.minHeight = options.minHeight || '160px';
      this.onChange = typeof options.onChange === 'function' ? options.onChange : () => {};
      this.initialValue = options.initialValue || '';
    }

    render() {
      if (!this.container) return;
      this.container.innerHTML = `
        <div class="eh-rich-editor" style="border:1px solid var(--eh-border, #cbd5e1);border-radius:10px;overflow:hidden;background:var(--eh-surface, #fff);">
          <div class="eh-re-toolbar" role="toolbar" aria-label="Formatting options"
            style="display:flex;flex-wrap:wrap;gap:4px;padding:8px;border-bottom:1px solid var(--eh-border, #e2e8f0);background:var(--eh-surface-muted, #f8fafc);">
            <button type="button" data-cmd="bold" title="Bold" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;font-weight:700;">B</button>
            <button type="button" data-cmd="italic" title="Italic" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;font-style:italic;">I</button>
            <button type="button" data-cmd="underline" title="Underline" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;text-decoration:underline;">U</button>
            <button type="button" data-cmd="formatBlock" data-val="H3" title="Heading" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;font-weight:600;">H3</button>
            <button type="button" data-cmd="insertUnorderedList" title="Bullet List" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;">• List</button>
            <button type="button" data-cmd="insertOrderedList" title="Numbered List" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;">1. List</button>
            <button type="button" data-cmd="formatBlock" data-val="BLOCKQUOTE" title="Quote" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;">“Quote”</button>
            <button type="button" data-cmd="createLink" title="Insert Link" style="padding:4px 9px;border:1px solid #cbd5e1;border-radius:5px;background:#fff;cursor:pointer;">Link</button>
          </div>
          <div class="eh-re-surface" contenteditable="true" role="textbox" aria-multiline="true"
            data-placeholder="${this.placeholder}"
            style="padding:12px 14px;min-height:${this.minHeight};outline:none;line-height:1.6;font-size:14px;">${sanitizeHtml(this.initialValue)}</div>
        </div>
      `;

      const surface = this.container.querySelector('.eh-re-surface');
      this.container.querySelectorAll('.eh-re-toolbar button').forEach((btn) => {
        btn.addEventListener('click', () => {
          surface.focus();
          const cmd = btn.dataset.cmd;
          if (cmd === 'createLink') {
            const url = window.prompt('Enter HTTPS URL:');
            if (url && /^https?:\/\//i.test(url.trim())) {
              document.execCommand('createLink', false, url.trim());
            }
          } else {
            document.execCommand(cmd, false, btn.dataset.val || null);
          }
          this.onChange(this.getValue());
        });
      });

      surface.addEventListener('input', () => {
        this.onChange(this.getValue());
      });
    }

    getValue() {
      const surface = this.container && this.container.querySelector('.eh-re-surface');
      return surface ? sanitizeHtml(surface.innerHTML) : '';
    }

    setValue(html) {
      const surface = this.container && this.container.querySelector('.eh-re-surface');
      if (surface) surface.innerHTML = sanitizeHtml(html);
    }
  }

  RichEditor.sanitizeHtml = sanitizeHtml;
  global.EHRichEditor = RichEditor;
})(window);
