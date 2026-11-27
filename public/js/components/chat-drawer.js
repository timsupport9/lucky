/**
 * ExpertHub Direct Messaging & Live Chat Drawer (public/js/components/chat-drawer.js)
 */
(function (global) {
  'use strict';

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  const ChatDrawer = {
    open(options = {}) {
      const existing = document.getElementById('eh-chat-drawer');
      if (existing) existing.remove();

      const recipientName = options.recipientName || 'Direct Message';
      const recipientId = options.recipientId || '';
      const messages = Array.isArray(options.messages) ? options.messages.slice() : [];
      const onSend = typeof options.onSend === 'function' ? options.onSend : null;

      const drawer = document.createElement('aside');
      drawer.id = 'eh-chat-drawer';
      drawer.setAttribute('aria-label', `Chat with ${recipientName}`);
      drawer.style.cssText = `
        position:fixed;top:0;right:0;bottom:0;width:min(400px,100vw);z-index:9970;
        background:#fff;border-left:1px solid #e2e8f0;box-shadow:-12px 0 32px rgba(15,23,42,0.14);
        display:flex;flex-direction:column;
      `;

      const renderMessages = () => {
        const list = drawer.querySelector('#eh-chat-messages');
        if (!list) return;
        list.innerHTML = messages
          .map(
            (m) => `
            <div style="padding:10px 12px;border-radius:10px;background:${m.outgoing ? '#eff6ff' : '#f1f5f9'};align-self:${m.outgoing ? 'flex-end' : 'flex-start'};max-width:85%;">
              <div style="font-size:13.5px;color:#0f172a;">${esc(m.body)}</div>
              <div style="font-size:11px;color:#64748b;margin-top:3px;">${esc(m.time || 'Now')}</div>
            </div>`
          )
          .join('') || '<div style="color:#94a3b8;font-size:13px;text-align:center;margin-top:24px;">Start a conversation below.</div>';
        list.scrollTop = list.scrollHeight;
      };

      drawer.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid #e2e8f0;">
          <div>
            <div style="font-weight:700;font-size:15px;">${esc(recipientName)}</div>
            <div style="font-size:11.5px;color:#64748b;">${recipientId ? 'ID: ' + esc(recipientId) : 'Direct thread'}</div>
          </div>
          <button type="button" id="eh-close-chat-drawer" style="border:none;background:#f1f5f9;border-radius:8px;padding:6px 10px;cursor:pointer;font-weight:700;">✕</button>
        </div>
        <div id="eh-chat-messages" style="flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px;"></div>
        <form id="eh-chat-send-form" style="display:flex;gap:8px;padding:12px 14px;border-top:1px solid #e2e8f0;background:#f8fafc;">
          <input type="text" name="body" placeholder="Type a message..." required
            style="flex:1;padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:13.5px;" />
          <button type="submit" style="padding:8px 14px;border-radius:8px;border:none;background:#1e3a8a;color:#fff;font-weight:600;cursor:pointer;font-size:13px;">
            Send
          </button>
        </form>
      `;

      document.body.appendChild(drawer);
      renderMessages();

      drawer.querySelector('#eh-close-chat-drawer').addEventListener('click', () => drawer.remove());
      drawer.querySelector('#eh-chat-send-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = e.target.elements.body;
        const text = String(input.value || '').trim();
        if (!text) return;
        messages.push({ body: text, outgoing: true, time: new Date().toLocaleTimeString() });
        input.value = '';
        renderMessages();
        if (onSend) {
          await onSend(text, recipientId);
        }
      });

      return drawer;
    }
  };

  global.EHChatDrawer = ChatDrawer;
})(window);
