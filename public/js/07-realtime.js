/**
 * ExpertHub Realtime Client (07-realtime.js)
 * Singleton WebSocket / Socket.IO client managing connection authentication,
 * heartbeat pings, exponential reconnect backoff, room subscription tracking,
 * and typed event dispatching across all dashboards.
 */
(function (global) {
  'use strict';

  const DEFAULT_CONFIG = {
    path: '/socket.io',
    reconnectBaseMs: 1000,
    reconnectMaxMs: 30000,
    heartbeatIntervalMs: 25000,
    maxQueuedMessages: 100
  };

  class ExpertHubRealtime {
    constructor(config = {}) {
      this.config = Object.assign({}, DEFAULT_CONFIG, config);
      this.socket = null;
      this.ws = null;
      this.status = 'disconnected'; // disconnected | connecting | connected | reconnecting
      this.reconnectAttempts = 0;
      this.reconnectTimer = null;
      this.heartbeatTimer = null;
      this.manualClose = false;
      this.rooms = new Set();
      this.listeners = new Map();
      this.outboundQueue = [];
      this.lastPongAt = null;
    }

    init(options = {}) {
      Object.assign(this.config, options);
      this.manualClose = false;
      this.connect();

      if (typeof window !== 'undefined') {
        window.addEventListener('online', () => {
          if (this.status !== 'connected' && !this.manualClose) {
            this.reconnectAttempts = 0;
            this.connect();
          }
        });
        window.addEventListener('offline', () => {
          this._setStatus('disconnected');
        });
      }
      return this;
    }

    _getAuthToken() {
      try {
        if (global.EHAuth && typeof global.EHAuth.getToken === 'function') {
          return global.EHAuth.getToken();
        }
        if (global.state && global.state.token) {
          return global.state.token;
        }
        return localStorage.getItem('eh_token') || sessionStorage.getItem('eh_token') || '';
      } catch (_) {
        return '';
      }
    }

    _setStatus(nextStatus) {
      if (this.status === nextStatus) return;
      const prev = this.status;
      this.status = nextStatus;
      this._emitLocal('connection:status', { status: nextStatus, previous: prev, attempts: this.reconnectAttempts });
    }

    connect() {
      if (this.status === 'connecting' || this.status === 'connected') return;
      this._clearTimers();
      this._setStatus(this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting');

      const token = this._getAuthToken();

      // Prefer Socket.IO if loaded globally, otherwise fallback to native WebSocket
      if (typeof global.io === 'function') {
        try {
          this.socket = global.io({
            path: this.config.path,
            auth: { token },
            transports: ['websocket', 'polling'],
            reconnection: false
          });

          this.socket.on('connect', () => {
            this.reconnectAttempts = 0;
            this._setStatus('connected');
            this._resubscribeRooms();
            this._flushQueue();
            this._startHeartbeat();
          });

          this.socket.on('disconnect', (reason) => {
            this._stopHeartbeat();
            this._setStatus('disconnected');
            if (!this.manualClose && reason !== 'io client disconnect') {
              this._scheduleReconnect();
            }
          });

          this.socket.on('connect_error', (err) => {
            this._emitLocal('connection:error', { message: err && err.message ? err.message : 'Socket connection failed' });
            if (!this.manualClose) {
              this._scheduleReconnect();
            }
          });

          this.socket.onAny((event, payload) => {
            if (event === 'pong') {
              this.lastPongAt = Date.now();
              return;
            }
            this._emitLocal(event, payload);
          });
        } catch (err) {
          this._emitLocal('connection:error', { message: err.message });
          this._scheduleReconnect();
        }
        return;
      }

      // Native WebSocket fallback
      try {
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const query = token ? `?token=${encodeURIComponent(token)}` : '';
        const url = `${proto}//${window.location.host}/ws${query}`;
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
          this.reconnectAttempts = 0;
          this._setStatus('connected');
          this._resubscribeRooms();
          this._flushQueue();
          this._startHeartbeat();
        };

        this.ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data);
            if (msg.type === 'pong') {
              this.lastPongAt = Date.now();
              return;
            }
            if (msg.type) {
              this._emitLocal(msg.type, msg.payload !== undefined ? msg.payload : msg);
            }
          } catch (_) {
            this._emitLocal('raw:message', evt.data);
          }
        };

        this.ws.onclose = () => {
          this._stopHeartbeat();
          this._setStatus('disconnected');
          if (!this.manualClose) {
            this._scheduleReconnect();
          }
        };

        this.ws.onerror = () => {
          this._emitLocal('connection:error', { message: 'WebSocket transport error' });
        };
      } catch (err) {
        this._emitLocal('connection:error', { message: err.message });
        this._scheduleReconnect();
      }
    }

    disconnect() {
      this.manualClose = true;
      this._clearTimers();
      if (this.socket) {
        this.socket.disconnect();
        this.socket = null;
      }
      if (this.ws) {
        this.ws.close(1000, 'Client disconnect');
        this.ws = null;
      }
      this._setStatus('disconnected');
    }

    _scheduleReconnect() {
      if (this.reconnectTimer || this.manualClose) return;
      const exp = Math.min(
        this.config.reconnectMaxMs,
        this.config.reconnectBaseMs * Math.pow(2, this.reconnectAttempts)
      );
      const jitter = Math.floor(Math.random() * 400);
      const delay = exp + jitter;
      this.reconnectAttempts += 1;
      this._setStatus('reconnecting');

      this.reconnectTimer = setTimeout(() => {
        this.reconnectTimer = null;
        this.connect();
      }, delay);
    }

    _startHeartbeat() {
      this._stopHeartbeat();
      this.heartbeatTimer = setInterval(() => {
        if (this.status === 'connected') {
          this.send('ping', { ts: Date.now() }, { queueIfOffline: false });
        }
      }, this.config.heartbeatIntervalMs);
    }

    _stopHeartbeat() {
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
    }

    _clearTimers() {
      this._stopHeartbeat();
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
    }

    joinRoom(roomName) {
      if (!roomName) return;
      this.rooms.add(roomName);
      if (this.status === 'connected') {
        this.send('room:join', { room: roomName }, { queueIfOffline: false });
      }
    }

    leaveRoom(roomName) {
      if (!roomName) return;
      this.rooms.delete(roomName);
      if (this.status === 'connected') {
        this.send('room:leave', { room: roomName }, { queueIfOffline: false });
      }
    }

    _resubscribeRooms() {
      this.rooms.forEach((room) => {
        this.send('room:join', { room }, { queueIfOffline: false });
      });
    }

    send(event, payload = {}, options = { queueIfOffline: true }) {
      if (this.status === 'connected') {
        if (this.socket) {
          this.socket.emit(event, payload);
          return true;
        }
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: event, payload }));
          return true;
        }
      }

      if (options.queueIfOffline !== false) {
        if (this.outboundQueue.length >= this.config.maxQueuedMessages) {
          this.outboundQueue.shift();
        }
        this.outboundQueue.push({ event, payload, queuedAt: Date.now() });
      }
      return false;
    }

    _flushQueue() {
      while (this.outboundQueue.length > 0 && this.status === 'connected') {
        const item = this.outboundQueue.shift();
        this.send(item.event, item.payload, { queueIfOffline: false });
      }
    }

    on(event, handler) {
      if (typeof handler !== 'function') return () => {};
      if (!this.listeners.has(event)) {
        this.listeners.set(event, new Set());
      }
      this.listeners.get(event).add(handler);
      return () => this.off(event, handler);
    }

    off(event, handler) {
      const set = this.listeners.get(event);
      if (set) {
        set.delete(handler);
        if (set.size === 0) this.listeners.delete(event);
      }
    }

    _emitLocal(event, payload) {
      const set = this.listeners.get(event);
      if (set) {
        set.forEach((fn) => {
          try {
            fn(payload);
          } catch (err) {
            console.error(`[EHRealtime] Listener error for "${event}":`, err);
          }
        });
      }
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
        window.dispatchEvent(new CustomEvent(`eh:rt:${event}`, { detail: payload }));
      }
    }
  }

  global.EHRealtime = new ExpertHubRealtime();
})(window);
