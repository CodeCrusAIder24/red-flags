// Spielregeln für Räume. Läuft nur auf dem Handy des Hosts.
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
class Fail extends Error {}
const need = (ok, msg) => { if (!ok) throw new Fail(msg); };
const token = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2, '0')).join('');
const ROOM = 'redflag-raum3', COLLECTION = 'redflag-sammlung';
let room = store.get(ROOM);
if (room && Date.now() - room.touched > 24 * 60 * 60 * 1000) { room = null; store.set(ROOM, null); }
if (!store.get(COLLECTION)) {                      // Zettel aus der vorigen Spielversion in die Sammlung retten
  const old = store.get('redflag-raum2'), g = {all:emptyPot()};
  try {
    for (const k of ['red','green']) { for (const f of old.pot[k]) collect(g, k, f.text, f.by); for (const p of old.players) { for (const f of p[k]) collect(g, k, f.text, p.id); for (const t of p.date[k === 'red' ? 'flags' : 'green']) collect(g, k, t, ''); } }
    store.set(COLLECTION, g.all);
  } catch {}
  store.set('redflag-raum2', null);
}

function addPlayer(rawName){
  const name = clean(rawName, 20);
  need(name, 'Bitte gib deinen Namen ein.');
  need(room.players.length < 20, 'Der Raum ist voll.');
  need(!room.players.some(p => p.name.toLowerCase() === name.toLowerCase()), 'Der Name ist hier schon vergeben. Nimm einen anderen.');
  const p = {id:token(5), token:token(18), name, red:[], green:[]};
  p.date = newDate(room);
  room.players.push(p);
  return p;
}
function removePlayer(pid){
  const p = byId(room, pid);
  if (!p) return;
  for (const k of ['red','green']) for (const f of p[k]) collect(room, k, f.text, pid);   // Zettel bleiben in der Sammlung
  if (room.phase === 'draw' && room.order.includes(pid)) {
    if (p.date.flags.length) room.history.push({by:pid, name:p.name, date:p.date, end:'open'});
    p.date.flags = [];
    if (current(room) === p) advance(room);
    if (room.phase === 'draw') { const now = room.order[room.turn]; room.order = room.order.filter(x => x !== pid); room.turn = Math.max(0, room.order.indexOf(now)); }
  }
  room.order = room.order.filter(x => x !== pid);
  room.players = room.players.filter(x => x !== p);
}
const totals = k => room.all[k].length + room.players.reduce((n, p) => n + p[k].length, 0);
const stepOf = () => `${room.phase}-${room.moves}`;
function view(me){
  const on = room.phase === 'draw';
  return {
    code:room.code, phase:room.phase, per:room.per, greens:room.greens, rounds:room.rounds, drawn:room.drawn, moves:room.moves,
    turn:on ? room.order[room.turn] : '', kind:nextKind(room), left:room.pot.red.length,
    me:{id:me.id, name:me.name, host:me.id === room.host},
    players:room.players.map(p => ({id:p.id, name:p.name, host:p.id === room.host, red:p.red.length, green:p.green.length, date:on && room.order.includes(p.id) ? p.date : null})),
    mine:{red:me.red, green:me.green}, myDate:me.date, totalRed:totals('red'), totalGreen:totals('green'), history:room.phase === 'write' ? [] : room.history
  };
}
// Ziehen darf, wer dran ist. Der Host darf für jemanden weitermachen, der gerade weg ist.
function myTurn(me, b){
  need(room.phase === 'draw' && b.at === stepOf(), 'Das ist schon passiert.');
  need(current(room) === me || me.id === room.host, 'Du bist gerade nicht dran.');
}

const actions = {
  flag(me, b){
    const k = b.kind === 'green' ? 'green' : 'red', text = clean(b.text, 120);
    need(room.phase === 'write', 'Gerade wird nicht geschrieben.');
    need(k === 'red' || room.greens, 'Dieses Spiel läuft ohne Green Flags.');
    need(me[k].length < MOST, 'Mehr passen gerade nicht hinein.');
    need(text, 'Schreib erst etwas auf den Zettel.');
    me[k].push({id:token(5), text});
  },
  more(me, b){                                    // mitten im Spiel nachwerfen
    const k = b.kind === 'green' ? 'green' : 'red', text = clean(b.text, 120);
    need(room.phase === 'draw', 'Das Spiel läuft gerade nicht.');
    need(text, 'Schreib erst etwas auf den Zettel.');
    need(collect(room, k, text, me.id), 'Den Zettel gibt es schon.');
    if (k === 'red' || room.greens) room.pot[k].push({text, by:me.id});
  },
  del(me, b){
    need(room.phase === 'write', 'Die Zettel sind schon eingesammelt.');
    for (const k of ['red','green']) me[k] = me[k].filter(f => f.id !== b.id);
  },
  reroll(me){ need(room.phase === 'write', 'Das Spiel läuft schon.'); me.date = newDate(room); },
  start(me, b, host){
    host(); need(room.phase === 'write', 'Das Spiel läuft schon.');
    for (const p of room.players) for (const k of ['red','green']) { for (const f of p[k]) collect(room, k, f.text, p.id); p[k] = []; }
    const lack = lackText(room.players.length, room.all.red.length); need(!lack, lack);
    startDraw(room);
  },
  draw(me, b){ myTurn(me, b); drawFlag(room); },
  pass(me, b){ myTurn(me, b); need(room.drawn, 'Zieh erst einen Zettel.'); stay(room); },
  out(me, b){ myTurn(me, b); need(nextKind(room) === 'red', 'Aussteigen geht erst bei den Red Flags.'); stepOut(room); },
  finish(me, b, host){ host(); need(room.phase === 'draw', 'Das Spiel ist schon vorbei.'); endGame(room); },
  again(me, b, host){
    host(); need(room.phase === 'end', 'Das Spiel läuft noch.');
    Object.assign(room, {phase:'write', order:[], turn:0, drawn:false, history:[], pot:emptyPot()});
    for (const p of room.players) p.date = newDate(room);
  },
  kick(me, b, host){ host(); need(b.id !== me.id, 'Nutze „Raum verlassen“.'); removePlayer(b.id); },
  leave(me){ if (me.id === room.host) { for (const p of room.players) for (const k of ['red','green']) for (const f of p[k]) collect(room, k, f.text, p.id); keepRoom(); room = null; } else removePlayer(me.id); }
};

const keepRoom = () => { store.set(ROOM, room); if (room) store.set(COLLECTION, room.all); };
function createRoom(o){
  room = {code:Array.from({length:5}, () => LETTERS[crypto.getRandomValues(new Uint32Array(1))[0] % LETTERS.length]).join(''),
    per:o.per, greens:o.greens, rounds:o.rounds, players:[], all:o.keep && store.get(COLLECTION) || emptyPot(), pot:emptyPot(), phase:'write', order:[], turn:0, drawn:false, moves:0, opening:0, history:[], v:1, touched:Date.now()};
  try { const p = addPlayer(o.name); room.host = p.id; keepRoom(); return {code:room.code, token:p.token}; }
  catch (e) { room = null; throw e; }
}
function handle(b){
  try {
    if (!room || b.code !== room.code) return {gone:true, error:'Der Host hat den Raum geschlossen.'};
    if (b.do === 'join') { const p = addPlayer(b.name); if (room.phase === 'draw') { room.order.push(p.id); if (room.pot.green.length && !room.opening) pick(room, p, 'green'); } room.v++; room.touched = Date.now(); keepRoom(); return {code:room.code, token:p.token}; }
    const me = room.players.find(p => p.token === b.token);
    if (!me) return {gone:true, error:'Du bist nicht mehr in diesem Raum.'};
    if (b.do !== 'state') {
      need(Object.hasOwn(actions, b.do), 'Unbekannte Aktion.');
      actions[b.do](me, b, () => need(me.id === room.host, 'Das kann nur der Host.'));
      if (room) { room.v++; room.touched = Date.now(); }
      keepRoom();
      if (b.do === 'leave') return {gone:true};
    }
    return b.v === room.v ? {same:true} : {v:room.v, step:stepOf(), state:view(me)};
  } catch (e) {
    if (e instanceof Fail) return {error:e.message};
    console.error(e); return {error:'Das hat nicht geklappt.'};
  }
}
