// Spielregeln für Räume. Läuft nur auf dem Handy des Hosts.
const LETTERS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
class Fail extends Error {}
const need = (ok, msg) => { if (!ok) throw new Fail(msg); };
const token = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2, '0')).join('');
let room = store.get('redflag-raum2');
if (room && Date.now() - room.touched > 24 * 60 * 60 * 1000) { room = null; store.set('redflag-raum2', null); }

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
  for (const k of ['red','green']) room.pot[k].push(...p[k].map(f => ({text:f.text, by:pid})));   // Zettel bleiben im Topf
  if (room.phase === 'draw' && room.order.includes(pid)) {
    p.date.out = true;
    if (current(room) === p) advance(room);
    const now = room.order[room.turn];
    room.order = room.order.filter(x => x !== pid);
    room.turn = Math.max(0, room.order.indexOf(now));
  } else room.order = room.order.filter(x => x !== pid);
  room.players = room.players.filter(x => x !== p);
  delete room.votes[pid];
  for (const v of Object.values(room.votes)) delete v[pid];
  if (room.phase === 'gallery') maybeFinish();
}
const voted = p => room.order.every(id => id === p.id || id in (room.votes[p.id] || {}));
const maybeFinish = () => { if (room.players.every(voted)) room.phase = 'end'; };
const totals = k => room.pot[k].length + room.players.reduce((n, p) => n + p[k].length, 0);
const stepOf = () => `${room.phase}-${room.stage}-${room.turn}-${room.drawn}`;

function view(me){
  const playing = room.phase !== 'write';
  return {
    code:room.code, phase:room.phase, per:room.per, greens:room.greens, rounds:room.rounds,
    stage:room.stage, drawn:room.drawn, turn:room.phase === 'draw' ? room.order[room.turn] : '',
    me:{id:me.id, name:me.name, host:me.id === room.host},
    players:room.players.map(p => ({id:p.id, name:p.name, host:p.id === room.host, red:p.red.length, green:p.green.length, voted:playing && voted(p),
      date:playing && room.order.includes(p.id) ? p.date : null, votes:room.phase === 'end' && room.order.includes(p.id) ? verdicts(room, p) : null})),
    mine:{red:me.red, green:me.green}, myDate:me.date, totalRed:totals('red'), totalGreen:totals('green'), myVotes:room.votes[me.id] || {}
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
    need(me[k].length < (k === 'red' ? room.per : room.greens), 'Davon hast du schon alle geschrieben.');
    need(text, 'Schreib erst etwas auf den Zettel.');
    me[k].push({id:token(5), text});
  },
  del(me, b){
    need(room.phase === 'write', 'Die Zettel sind schon eingesammelt.');
    for (const k of ['red','green']) me[k] = me[k].filter(f => f.id !== b.id);
  },
  reroll(me){ need(room.phase === 'write', 'Das Spiel läuft schon.'); me.date = newDate(room); },
  start(me, b, host){
    host(); need(room.phase === 'write', 'Das Spiel läuft schon.');
    need(room.players.length > 1, 'Ihr müsst mindestens zu zweit sein.');
    const m = missingText(missing(room, totals('red'), totals('green'))); need(!m, m);
    for (const p of room.players) for (const k of ['red','green']) { room.pot[k].push(...p[k].map(f => ({text:f.text, by:p.id}))); p[k] = []; }
    startDraw(room);
  },
  draw(me, b){ myTurn(me, b); drawFlag(room); },
  pass(me, b){ myTurn(me, b); need(room.drawn, 'Zieh erst einen Zettel.'); advance(room); },
  out(me, b){ myTurn(me, b); need(room.stage > 0, 'Aussteigen geht erst bei den Red Flags.'); stepOut(room); },
  vote(me, b){
    need(room.phase === 'gallery', 'Die Abstimmung ist vorbei.');
    need(b.id !== me.id && room.order.includes(b.id), 'Hier kannst du nicht abstimmen.');
    (room.votes[me.id] ??= {})[b.id] = b.yes === true;
    maybeFinish();
  },
  finish(me, b, host){ host(); need(room.phase === 'gallery', 'Gerade wird nicht abgestimmt.'); room.phase = 'end'; },
  again(me, b, host){
    host(); need(room.phase === 'end', 'Das Spiel läuft noch.');
    Object.assign(room, {phase:'write', order:[], stage:0, turn:0, drawn:false, votes:{}});
    for (const p of room.players) p.date = newDate(room);
  },
  kick(me, b, host){ host(); need(b.id !== me.id, 'Nutze „Raum verlassen“.'); removePlayer(b.id); },
  leave(me){ if (me.id === room.host) room = null; else removePlayer(me.id); }
};

const keepRoom = () => store.set('redflag-raum2', room);
function createRoom(o){
  room = {code:Array.from({length:5}, () => LETTERS[crypto.getRandomValues(new Uint32Array(1))[0] % LETTERS.length]).join(''),
    per:o.per, greens:o.greens, rounds:o.rounds, players:[], pot:{red:[], green:[]}, phase:'write', order:[], stage:0, turn:0, drawn:false, votes:{}, v:1, touched:Date.now()};
  try { const p = addPlayer(o.name); room.host = p.id; keepRoom(); return {code:room.code, token:p.token}; }
  catch (e) { room = null; throw e; }
}
function handle(b){
  try {
    if (!room || b.code !== room.code) return {gone:true, error:'Der Host hat den Raum geschlossen.'};
    if (b.do === 'join') { const p = addPlayer(b.name); room.v++; room.touched = Date.now(); keepRoom(); return {code:room.code, token:p.token}; }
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
