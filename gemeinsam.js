// Gemeinsam genutzt von beiden Spielarten: Zeichnungen, Mischen, Zettel-Formular
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const rnd = n => Math.floor(Math.random() * n);
const shuffle = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v){ try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const NAMES = ['Alex', 'Robin', 'Kim', 'Luca', 'Sam', 'Toni', 'Charlie', 'Mika', 'Noa', 'Jona', 'Sascha', 'Nico',
  'Jamie', 'Deniz', 'Bente', 'Kaya', 'Marlin', 'Jules', 'Eli', 'Rene', 'Finn', 'Ari', 'Lou', 'Maxi'];
const flagIcon = c => `<svg viewBox="0 0 24 26" aria-hidden="true"><path d="M3 1v24" stroke="#2b0710" stroke-width="3" stroke-linecap="round"/><path d="M5 3c5-3 9 3 17 0v11c-8 3-12-3-17 0z" fill="${c}"/></svg>`;
const FLAG = flagIcon('#d3122a'), GREEN = flagIcon('#17703d');
const HERO = `<svg viewBox="0 0 520 210" aria-hidden="true">
<path d="M64 14v196" stroke="#2b0710" stroke-width="14" stroke-linecap="round"/>
<path d="M72 26c90-44 170 40 268 6 60-20 110-14 170 4-24 26-30 48-20 78 6 20 14 34 24 46-70-16-118-14-176 6-96 32-176-46-266-6z" fill="#8f0a1c" transform="translate(6 10)"/>
<path d="M72 26c90-44 170 40 268 6 60-20 110-14 170 4-24 26-30 48-20 78 6 20 14 34 24 46-70-16-118-14-176 6-96 32-176-46-266-6z" fill="#fff8f5"/>
<path d="M190 27c-14 40-12 90 4 134 24 8 50 16 76 16-20-46-22-92-10-136-24-3-47-9-70-14z" fill="#ffc9d2"/>
<path d="M352 132c-34-22-46-40-40-56 7-17 30-15 40 3 10-18 33-20 40-3 6 16-6 34-40 56z" fill="#d3122a"/>
<path d="M352 74l-9 17 16 11-10 20" fill="none" stroke="#fff8f5" stroke-width="6" stroke-linejoin="round"/></svg>`;

// Erfundenes Porträt aus einer Zufallszahl
function face(n){
  const pick = (a,d) => a[Math.floor(n/d) % a.length];
  const skin = pick(['#f3c7a5','#d99b6c','#8d5636','#fbdcc4','#b87749'],1), hair = pick(['#2b1a14','#7a3e1d','#e0b04c','#b5381f','#5b5560'],5),
    top = pick(['#1f5f8b','#f2b134','#2b0710','#e8e2d6','#5a3e85'],25), bg = pick(['#ffc9d2','#f9b38c','#bcd9ea','#f6d98a'],125);
  const back = pick(['<path d="M178 96c0-70 164-70 164 0v112H178z"/>','','<circle cx="260" cy="38" r="26"/>',''],500);
  const front = pick(['<path d="M194 118c-10-88 142-88 132 0-20-40-60-52-132 0z"/>','<path d="M194 112c-6-80 138-84 132 0-10-24-26-34-40-36-30 18-70 10-92 36z"/>','<path d="M192 110c-4-20 6-60 26-52 6-24 34-22 42-8 12-16 40-12 44 8 20-4 28 30 24 52-40-26-96-26-136 0z"/>'],2000);
  const eyes = pick(['<circle cx="236" cy="122" r="6"/><circle cx="284" cy="122" r="6"/>','<path d="M226 124q10-12 20 0M274 124q10-12 20 0" fill="none" stroke="#2b0710" stroke-width="5" stroke-linecap="round"/>','<circle cx="236" cy="122" r="5"/><circle cx="284" cy="122" r="5"/><path d="M218 122a18 16 0 1 0 36 0a18 16 0 1 0-36 0M266 122a18 16 0 1 0 36 0a18 16 0 1 0-36 0M254 120h12" fill="none" stroke="#2b0710" stroke-width="4"/>'],6000);
  const mouth = pick(['M240 152q20 18 40 0','M242 156q22 6 36-6','M244 154h32'],18000);
  return `<svg viewBox="0 0 520 230" role="img" aria-label="Gezeichnetes Porträt"><path fill="${bg}" d="M0 0h520v230H0z"/><circle cx="420" cy="60" r="100" fill="#fff" opacity=".3"/>
<g fill="${hair}">${back}</g><path d="M140 230c4-48 60-58 120-58s116 10 120 58z" fill="${top}"/><path d="M238 150h44v36q-22 20-44 0z" fill="${skin}"/><path d="M238 170q22 16 44 0v8q-22 18-44 0z" opacity=".18"/>
<path d="M200 104c0-64 120-64 120 0 0 50-28 78-60 78s-60-28-60-78z" fill="${skin}"/><g fill="${hair}">${front}</g><g fill="#2b0710">${eyes}</g><path d="${mouth}" fill="none" stroke="#2b0710" stroke-width="5" stroke-linecap="round"/></svg>`;
}


let msgTimer;
function say(t){ const m = $('#msg'); m.textContent = t; m.hidden = false; clearTimeout(msgTimer); msgTimer = setTimeout(() => m.hidden = true, 4000); }

// ---- Spielregeln, für beide Spielarten gleich ----
// g: {players:[{id, name, date}], all, pot, greens, rounds, order, turn, drawn, moves, history, phase}
// all = Sammlung aller Zettel, wächst von Spiel zu Spiel. pot = was im laufenden Spiel noch zu ziehen ist.
// Zettel: {text, by}. history: abgeschlossene Dates {by, name, date, end:'out'|'done'|'open'}
const emptyPot = () => ({red:[], green:[]});
function newDate(g){
  const used = g.players.map(p => p.date?.name), free = NAMES.filter(n => !used.includes(n));
  return {name:free[rnd(free.length)] || NAMES[rnd(NAMES.length)], age:21 + rnd(19), look:rnd(1e6), green:[], flags:[]};
}
const byId = (g, id) => g.players.find(p => p.id === id);
const current = g => byId(g, g.order[g.turn]);
const collect = (g, k, text, by) => {              // in die Sammlung, gleiche Zettel nur einmal
  if (g.all[k].length >= 1000 || g.all[k].some(f => f.text.toLowerCase() === text.toLowerCase())) return false;
  g.all[k].push({text, by}); return true;
};
const lackText = (people, red) => people < 2 ? 'Es fehlt noch mindestens eine Person.' : red < people ? `Es ${people - red > 1 ? 'fehlen' : 'fehlt'} noch ${people - red} Red Flag${people - red > 1 ? 's' : ''}.` : '';
const count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function pick(g, p, k){                            // möglichst keinen eigenen Zettel ziehen
  const pot = g.pot[k], others = pot.map((f, i) => i).filter(i => pot[i].by !== p.id);
  p.date[k === 'red' ? 'flags' : 'green'].push(pot.splice(others.length ? others[rnd(others.length)] : rnd(pot.length), 1)[0].text);
}
function startDraw(g){
  g.pot = {red:[...g.all.red], green:g.greens ? [...g.all.green] : []};
  for (const p of g.players) Object.assign(p.date, {green:[], flags:[]});
  Object.assign(g, {phase:'draw', order:g.players.map(p => p.id), turn:0, drawn:false, moves:0, history:[], opening:g.pot.green.length >= g.players.length ? g.players.length : 0});
}
const nextKind = g => g.opening > 0 && g.phase === 'draw' && (g.drawn || g.pot.green.length && !current(g).date.green.length) ? 'green' : 'red';   // in der ersten Runde zieht jeder eine Green Flag
function drawFlag(g){ if (g.drawn) return; pick(g, current(g), nextKind(g)); g.drawn = true; g.moves++; }
function endGame(g){
  for (const p of g.players) if (p.date.flags.length) g.history.push({by:p.id, name:p.name, date:p.date, end:'open'});
  Object.assign(g, {phase:'end', drawn:false, opening:0}); g.moves++;
}
function advance(g){
  g.moves++; g.drawn = false; if (g.opening) g.opening--;
  if (!g.pot.red.length) return endGame(g);
  g.turn = (g.turn + 1) % g.order.length;
}
function closeDate(g, end){                        // Date ablegen und sofort ein neues bekommen, samt Green Flag
  const p = current(g);
  g.history.push({by:p.id, name:p.name, date:p.date, end});
  p.date = newDate(g);
  if (g.pot.green.length && g.pot.red.length) pick(g, p, 'green');
}
function stay(g){ if (current(g).date.flags.length >= g.rounds) closeDate(g, 'done'); advance(g); }
function stepOut(g){ closeDate(g, 'out'); advance(g); }

// ---- Darstellung ----
function swap(html, box = app){                   // neu zeichnen, ohne den Tastaturfokus zu verlieren
  const f = document.activeElement?.closest?.('[data-a]'), d = f && box.contains(f) && {...f.dataset};
  box.innerHTML = html;
  if (d) [...box.querySelectorAll('[data-a]')].find(x => Object.keys(d).every(k => x.dataset[k] === d[k]))?.focus({preventScroll:true});
}
const small = n => face(n).replace('0 0 520 230', '150 10 220 220');
const status = x => ({out:`${esc(x.name)} ist ausgestiegen`, done:`${esc(x.name)} hat es durchgezogen`, open:`${esc(x.name)} war noch dabei`})[x.end] || `Das Date von ${esc(x.name)}`;
const flagRows = (d, isNew) => [...d.green.map(t => [GREEN, t]), ...d.flags.map(t => [FLAG, t])].map(([i, t], n, l) => `<li class="${isNew && n === l.length - 1 ? 'new' : ''}">${i}<span>${esc(t)}</span></li>`).join('');
const mini = x => `<article class="paper mini ${x.end === 'out' ? 'gone' : ''}"><div class="row">${small(x.date.look)}<div><h3>${esc(x.date.name)}, ${x.date.age}</h3><p class="small">${status(x)}</p></div></div><ul class="flags">${flagRows(x.date)}</ul></article>`;
function stageView(p, o){                         // große Karte der Person, die gerade dran ist
  const d = p.date, open = o.rounds - d.flags.length;
  return `<h2>${o.mine ? 'Du bist dran' : `${esc(p.name)} ist dran`}</h2><p>${o.kind === 'green' ? 'Zuerst zieht jeder eine Green Flag.' : `Noch ${count(o.left, 'Red Flag')} im Topf.`}</p>
    <article class="paper card">${face(d.look)}<div class="in"><h2>${esc(d.name)}, ${d.age}</h2><p>${status(p)}</p><ul class="flags">${flagRows(d, o.isNew)}${o.kind === 'green' && !d.green.length ? '<li class="off"><span>Green Flag</span></li>' : ''}${Array.from({length:open}, (_, i) => `<li class="off"><span>Red Flag ${d.flags.length + i + 1}</span></li>`).join('')}</ul></div></article>`;
}
function drawButtons(g, kind, flags){
  const out = kind === 'red' ? '<button class="light wide" data-a="out">Aussteigen</button>' : '';
  return !g.drawn ? `<button class="wide" data-a="draw">${kind === 'red' ? 'Red Flag ziehen' : 'Green Flag ziehen'}</button>${out}`
    : `<button class="wide" data-a="pass">${kind === 'green' ? 'Weiter' : flags >= g.rounds ? 'Date durchziehen' : 'Ich bleibe dabei'}</button>${out}`;
}
const gallery = (now, past) => `${now.length ? `<h2 style="margin-top:18px">Gerade am Daten</h2>${now.map(mini).join('')}` : ''}${past.length ? `<h2 style="margin-top:18px">Bisherige Dates</h2>${[...past].reverse().map(mini).join('')}` : ''}`;
const addBox = () => `<form class="paper stack" id="add"><label>Noch etwas in den Topf werfen<input id="more" maxlength="120" autocomplete="off"></label><div class="two"><button data-k="red">Als Red Flag</button><button data-k="green" class="green">Als Green Flag</button></div></form>`;

// Auswahl im Formular
const seg = (k, l, now) => `<div class="seg">${l.map(n => `<button type="button" data-a="set" data-k="${k}" data-n="${n}" aria-pressed="${now === n}">${n || 'Keine'}</button>`).join('')}</div>`;
const settings = v => `<fieldset><legend>Red Flags pro Person, mindestens</legend>${seg('per', [2,3,5,10], v.per)}</fieldset>
  <fieldset><legend>Green Flags pro Person, mindestens</legend>${seg('greens', [0,1,2,3], v.greens)}</fieldset>
  <fieldset><legend>Red Flags, bis ein Date durchgezogen ist</legend>${seg('rounds', [3,4,5], v.rounds)}</fieldset>`;

// Zettel schreiben: ein Feld, umschaltbar zwischen Red und Green Flags
const MOST = 30;                                  // so viele Zettel je Sorte darf eine Person höchstens schreiben
let kind = 'red', before = {red:0, green:0};
const dateBox = d => `<div class="paper row">${small(d.look)}<div><p class="small">Dein Date</p><h3>${esc(d.name)}, ${d.age}</h3></div><button class="light" data-a="reroll">Neu würfeln</button></div>`;
const writeBox = () => `<div id="date"></div><div class="paper stack"><div><h2 id="h"></h2><p id="hint" style="margin-top:6px"></p></div><div class="seg kind" id="kinds"></div>
  <form id="f" class="stack"><label><span id="q"></span><input id="txt" maxlength="120" autocomplete="off"></label><button>Zettel einwerfen</button></form>
  <ul class="notes" id="notes"></ul></div>`;
function patchWrite(mine, max, date){                  // mine und max: {red, green}
  $('#date').innerHTML = dateBox(date);
  const base = k => mine[k].length >= max[k], other = kind === 'red' ? 'green' : 'red';
  if (base(kind) && before[kind] < max[kind] && !base(other)) kind = other;   // Basis gerade geschafft: weiter zur anderen Sorte
  before = {red:mine.red.length, green:mine.green.length};
  const all = base('red') && base('green'), g = kind === 'green';
  $('#h').textContent = all ? 'Das reicht schon' : g ? 'Schreib eine Green Flag' : 'Schreib eine Red Flag';
  $('#hint').textContent = all ? 'Du hast noch Ideen? Wirf gern mehr ein, das geht auch während des Spiels.' : '';
  $('#q').textContent = g ? 'Was wäre für dich ein Pluspunkt?' : 'Was würde dich abschrecken?';
  $('#txt').placeholder = g ? 'Kocht jeden Sonntag für alle' : 'Hat zu viel Kontakt mit dem Ex';
  $('#f').hidden = mine[kind].length >= MOST; $('#kinds').hidden = !max.green;
  $('#kinds').innerHTML = [['red','Red Flags'],['green','Green Flags']].map(([k, t]) => `<button type="button" class="${k[0]}" data-a="kind" data-k="${k}" aria-pressed="${kind === k}"><b>${t}</b>${base(k) ? `${mine[k].length} geschrieben` : `${mine[k].length} von ${max[k]}`}</button>`).join('');
  $('#notes').innerHTML = ['red','green'].flatMap(k => mine[k].map((f, i) => `<li>${k === 'red' ? FLAG : GREEN}<span>${esc(f.text ?? f)}</span><button data-a="del" data-k="${k}" data-i="${i}" data-id="${esc(f.id ?? '')}">Löschen</button></li>`).reverse()).join('');
  return all;
}

// Rückblick: wer hatte welche Dates, und welche hätte er durchgezogen?
function endHtml(history, buttons){
  const people = new Map();
  for (const x of history) { const p = people.get(x.by) || {name:x.name, list:[], done:0, out:0, open:0}; people.set(x.by, p); p.list.push(x); p[x.end === 'done' ? 'done' : x.end === 'out' ? 'out' : 'open']++; }
  const l = [...people.values()].sort((a, b) => b.done - a.done || a.out - b.out), max = l[0]?.done || 0, top = l.filter(p => p.done === max).map(p => esc(p.name));
  const title = !max ? 'Niemand hat ein Date durchgezogen' : top.length === 1 ? `${top[0]} hat am meisten durchgezogen` : `${top.slice(0, -1).join(', ')} und ${top.at(-1)} haben am meisten durchgezogen`;
  const sum = p => [p.done && `${p.done} durchgezogen`, p.out && `${p.out} ausgestiegen`, p.open && `${p.open} noch offen`].filter(Boolean).join(', ');
  return `<div class="stack"><h2>${title}</h2><section class="paper"><ul class="who sum">${l.map(p => `<li><span>${esc(p.name)}</span><span>${sum(p)}</span></li>`).join('')}</ul></section>
    <div class="stack" style="margin:10px 0">${buttons}</div>${l.map(p => `<h2 style="margin-top:14px">${esc(p.name)}</h2>${p.list.map(mini).join('')}`).join('')}</div>`;
}
