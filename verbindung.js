// Verbindung zwischen den Handys. Zwei Wege gleichzeitig, der erste funktionierende gewinnt:
// 1. direkt (WebRTC über PeerJS), schnell, wird aber von manchen Netzen blockiert
// 2. über öffentliche MQTT-Vermittler, verschlüsselt mit einem Schlüssel aus dem Raumcode
// Jede Anfrage hat eine Nummer. Kommt sie doppelt an, führt der Host sie nur einmal aus.
const PEER_OPTIONS = {};
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const PREFIX = 'redflag-party-v3-';
// Zahlen aus fremden Nachrichten immer als Zahlen behandeln
const NUMBERS = new Set(['per','greens','rounds','moves','left','red','green','totalRed','totalGreen','age','look','v']);
const parse = t => JSON.parse(t, (k, v) => NUMBERS.has(k) && !Array.isArray(v) ? Number(v) || 0 : v);
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

// ---- Weg 2: Vermittler ----
async function secrets(code){
  const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:enc.encode('red-flag-raum-3'), iterations:200000}, base, 384));
  return {key:await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt','decrypt']),
    topic:'rfparty/' + Array.from(bits.slice(32), x => x.toString(16).padStart(2, '0')).join('')};
}
class Relay {
  constructor(code, inbox, onText, onReady){
    Object.assign(this, {inbox, onText, onReady, clients:new Map(), closed:false});
    this.ready = new Promise(ok => { this.markReady = ok; });
    this.secret = secrets(code);
    this.secret.then(s => { this.s = s; this.check(); });
    this.timer = setInterval(() => this.check(), 3000);
  }
  check(){
    if (this.closed || !this.s || document.hidden) return;
    for (const url of BROKERS) {
      const old = this.clients.get(url);
      if (old && (old.busy || old.c.isConnected())) continue;
      const c = new Paho.Client(url, 'rf' + token(9)), e = {c, busy:true, on:false};
      this.clients.set(url, e);
      const lost = () => { e.busy = e.on = false; };
      c.onConnectionLost = lost;
      c.onMessageArrived = m => this.receive(m.payloadBytes);
      try {
        c.connect({timeout:8, keepAliveInterval:20, cleanSession:true, onFailure:lost, onSuccess:() => {
          if (this.closed) return c.disconnect();
          c.subscribe(`${this.s.topic}/${this.inbox}`, {onFailure:lost, onSuccess:() => { e.busy = false; e.on = true; this.markReady(); this.onReady?.(); }});
        }});
      } catch { lost(); }
    }
  }
  async receive(bytes){
    if (bytes.length > 200000) return;
    try { this.onText(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.slice(0, 12)}, this.s.key, bytes.slice(12)))); } catch {}
  }
  async send(to, text){
    const s = await this.secret, iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, s.key, new TextEncoder().encode(text)));
    const out = new Uint8Array(12 + data.length); out.set(iv); out.set(data, 12);
    for (const e of this.clients.values()) if (e.on) try { const m = new Paho.Message(out); m.destinationName = `${s.topic}/${to}`; e.c.send(m); } catch {}
  }
  drop(){ for (const e of this.clients.values()) try { e.c.disconnect(); } catch {} this.clients.clear(); }
  restart(){ this.drop(); this.check(); }
  close(){ this.closed = true; clearInterval(this.timer); this.drop(); }
}

// ---- Host ----
let hostPeer = null, hostRelay = null, retryAt = 0;
const answered = new Map();                        // Nummer -> Antwort
function serve(code, text, reply){
  if (typeof text !== 'string' || text.length > 5000) return;
  let m; try { m = JSON.parse(text); } catch { return; }
  if (!m || !m.b || typeof m.b !== 'object' || typeof m.n !== 'string' || m.n.length > 40) return;
  let r = answered.get(m.n);
  if (!r) {
    r = handle({...m.b, code:m.b.code === code ? code : ''});
    if (m.b.do !== 'state') { answered.set(m.n, r); if (answered.size > 500) answered.delete(answered.keys().next().value); }
  }
  reply(JSON.stringify({n:m.n, r}), m);
}
function openPeer(code){
  return new Promise((ok, no) => {
    const peer = hostPeer = new Peer(PREFIX + code, PEER_OPTIONS);
    peer.on('open', ok);
    peer.on('error', e => {
      no(e);                                       // Netzfehler: Peer behalten, keepHost verbindet ihn neu
      if (['unavailable-id','invalid-id','ssl-unavailable'].includes(e.type)) { peer.destroy(); if (hostPeer === peer) { hostPeer = null; retryAt = Date.now() + 5000; } }
    });
    peer.on('connection', c => c.on('data', t => serve(code, t, a => { if (c.open) c.send(a); })));
  });
}
function openRelay(code){
  const r = hostRelay = new Relay(code, 'h', t => serve(code, t, (a, m) => { if (/^[0-9a-f]{12,40}$/.test(m.from)) r.send('g/' + m.from, a); }));
  return r.ready;
}
function keepHost(){                               // nach Neuladen oder Bildschirmsperre wieder erreichbar machen
  if (!room || document.hidden) return;
  if (!hostRelay) openRelay(room.code);
  if (!hostPeer) { if (Date.now() > retryAt) openPeer(room.code).catch(() => {}); }
  else if (hostPeer.disconnected && !hostPeer.destroyed) try { hostPeer.reconnect(); } catch {}
}
setInterval(keepHost, 3000); keepHost();
async function startHost(o){
  const r = createRoom(o);
  try { await limit(Promise.any([openPeer(r.code), openRelay(r.code)]), 15000); return r; }
  catch (e) { hostPeer?.destroy(); hostRelay?.close(); hostPeer = hostRelay = room = null; keepRoom(); throw e; }
}
function stopHost(){                               // Gäste sollen noch erfahren, dass Schluss ist
  const p = hostPeer, r = hostRelay; hostPeer = hostRelay = null;
  setTimeout(() => { p?.destroy(); r?.close(); }, 8000);
}

// ---- Gast ----
let guest = null;                                  // {code, id, relay, peer, conn, tries, waiting}
function closeGuest(){
  if (!guest) return;
  const g = guest; guest = null;
  clearTimeout(g.timer); g.relay.close(); g.peer?.destroy();
  for (const w of g.waiting.values()) w.no(new Error('closed'));
}
function openGuest(code){
  if (guest?.code === code) return guest;
  closeGuest();
  const g = guest = {code, id:token(9), tries:0, waiting:new Map()};
  g.relay = new Relay(code, 'g/' + g.id, t => arrive(g, t, false), () => { for (const w of g.waiting.values()) if (!g.conn) g.relay.send('h', w.text); });
  dial(g);
  return g;
}
function dial(g){                                  // direkten Weg im Hintergrund versuchen
  if (guest !== g) return;
  g.tries++;
  const peer = g.peer = new Peer(PEER_OPTIONS);
  let over = false;
  const again = () => { if (over) return; over = true; if (g.peer === peer) g.conn = null; peer.destroy(); clearTimeout(g.timer); g.timer = setTimeout(() => dial(g), g.tries > 5 ? 30000 : 5000); };
  peer.on('error', again);
  peer.on('open', () => {
    if (g.asked) return; g.asked = true;
    const c = peer.connect(PREFIX + g.code, {reliable:true});
    c.on('open', () => { g.conn = c; g.tries = 0; for (const w of g.waiting.values()) c.send(w.text); });
    c.on('data', t => arrive(g, t, true));
    c.on('close', again); c.on('error', again);
  });
  g.asked = false; g.hangUp = again;
  setTimeout(() => { if (!g.conn && g.peer === peer) again(); }, 15000);
}
function arrive(g, text, direct){
  let m; try { m = parse(text); } catch { return; }
  const w = g.waiting.get(m?.n); if (!w) return;
  g.waiting.delete(m.n);
  if (!direct && g.conn && Date.now() - w.at > 2000) g.hangUp?.();   // direkter Weg antwortet nicht mehr
  w.ok(m.r || {});
}
async function api(b, tries = 1){
  if (room && room.code === b.code) return parse(JSON.stringify(handle(b)));
  const n = token(9);
  for (let i = 1; ; i++) {
    const g = openGuest(b.code), text = JSON.stringify({n, b, from:g.id});
    const both = () => { if (g.conn?.open) g.conn.send(text); g.relay.send('h', text); };
    const timers = [setTimeout(both, 2500), setTimeout(both, 5000)];
    try {
      return await limit(new Promise((ok, no) => {
        g.waiting.set(n, {ok, no, text, at:Date.now()});
        if (g.conn?.open) g.conn.send(text); else g.relay.send('h', text);
      }), 9000);
    } catch (e) { if (i >= tries) throw e; }
    finally { timers.forEach(clearTimeout); g.waiting.delete(n); }
  }
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (Date.now() - hiddenAt > 5000) { hostRelay?.restart(); guest?.relay.restart(); }
  keepHost();
});
