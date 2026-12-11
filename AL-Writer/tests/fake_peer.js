(() => {
  class Conn {
    constructor(peer) { this.h = {}; this.peer = peer; this.open = false; }
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); }
    emit(e, d) { (this.h[e] || []).forEach(f => f(d)); }
    send(d) { window.__senden(JSON.parse(JSON.stringify(d))); }
    close() {}
  }
  class FakePeer {
    constructor(id) { this.id = id || ('kind-' + Math.random().toString(36).slice(2)); this.h = {}; window.__peer = this; setTimeout(() => this.emit('open', this.id), 10); }
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); }
    emit(e, d) { (this.h[e] || []).forEach(f => f(d)); }
    connect(id) { const c = new Conn(id); window.__conn = c; window.__ziel = id; setTimeout(() => c.emit('open'), 20); return c; }
    destroy() { this.destroyed = true; }
    reconnect() {}
  }
  window.__eingang = (d) => {
    if (d && d.typ === 'hallo') { window.__lpConn = new Conn('kind'); window.__peer.emit('connection', window.__lpConn); }
    window.__lpConn.emit('data', d);
  };
  window.__antwort = (d) => { window.__conn.emit('data', d); };
  Object.defineProperty(window, 'Peer', { get() { return FakePeer; }, set(v) {}, configurable: true });
})();
