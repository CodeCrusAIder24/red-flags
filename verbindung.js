// Verbindung zwischen den Handys (WebRTC über PeerJS). Der Raumcode ist die Adresse des Hosts.
const PEER_OPTIONS = {};
const PREFIX = 'redflag-party-v2-';
let hostPeer = null, guestPeer = null, link = null, counter = 0;
const open = new Map();
// Zahlen aus fremden Nachrichten immer als Zahlen behandeln
const NUMBERS = new Set(['per','greens','rounds','stage','red','green','totalRed','totalGreen','age','look','v']);
const parse = t => JSON.parse(t, (k, v) => NUMBERS.has(k) && !Array.isArray(v) ? Number(v) || 0 : v);

function openHost(){
  return new Promise((ok, no) => {
    const code = room.code, peer = new Peer(PREFIX + code, PEER_OPTIONS);
    hostPeer = peer;
    peer.on('open', ok);
    peer.on('error', e => {
      no(e);
      if (['browser-incompatible','peer-unavailable','webrtc'].includes(e.type)) return;
      peer.destroy();
      if (hostPeer === peer) hostPeer = null;     // keepHost versucht es erneut
    });
    peer.on('connection', c => c.on('data', raw => {
      if (typeof raw !== 'string' || raw.length > 5000) return c.close();
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (!m || !m.b || typeof m.b !== 'object') return;
      const r = handle({...m.b, code:m.b.code === code ? code : ''});
      if (c.open) c.send(JSON.stringify({n:m.n, r}));
    }));
  });
}
let hosting = false;
setInterval(async () => {                         // Host nach Neuladen oder Bildschirmsperre wieder erreichbar machen
  if (!room || hosting || document.hidden) return;
  if (hostPeer && !hostPeer.destroyed) { if (hostPeer.disconnected) hostPeer.reconnect(); return; }
  hosting = true;
  try { await openHost(); } catch {} finally { hosting = false; }
}, 4000);
async function startHost(o){
  for (let i = 0; ; i++) {
    const r = createRoom(o);
    hosting = true;
    try { await limit(openHost(), 12000); return r; }
    catch (e) {
      hostPeer?.destroy(); hostPeer = null; room = null; keepRoom();
      if (e.type !== 'unavailable-id' || i > 3) throw e;
    } finally { hosting = false; }
  }
}
function stopHost(){ const p = hostPeer; hostPeer = null; setTimeout(() => p?.destroy(), 8000); }   // Gäste erfahren noch, dass Schluss ist

const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
function closeGuest(){ guestPeer?.destroy(); guestPeer = null; link = null; for (const f of open.values()) f.no(new Error('closed')); open.clear(); }
function connect(code){
  if (link?.code === code) return link.ready;
  closeGuest();
  const peer = guestPeer = new Peer(PEER_OPTIONS);
  const mine = link = {code};
  const drop = () => { if (link === mine) closeGuest(); };
  link.ready = limit(new Promise((ok, no) => {
    peer.on('error', e => { no(e); drop(); });
    peer.on('open', () => {
      if (mine.conn) return;
      const c = mine.conn = peer.connect(PREFIX + code, {reliable:true});
      c.on('open', () => ok(c));
      c.on('close', () => { no(new Error('closed')); drop(); });
      c.on('error', e => { no(e); drop(); });
      c.on('data', raw => { let m; try { m = parse(raw); } catch { return; } const f = open.get(m?.n); if (f) { open.delete(m.n); f.ok(m.r || {}); } });
    });
  }), 15000);
  link.ready.catch(drop);
  return link.ready;
}
async function api(b){
  if (room && room.code === b.code) return parse(JSON.stringify(handle(b)));
  const c = await connect(b.code), n = ++counter;
  try { return await limit(new Promise((ok, no) => { open.set(n, {ok, no}); c.send(JSON.stringify({n, b})); }), 7000); }
  catch (e) { open.delete(n); if (link?.conn === c) closeGuest(); throw e; }
}
