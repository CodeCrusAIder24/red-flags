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

// ---- Spielregeln fürs Ziehen, für beide Spielarten gleich ----
// g: {players:[{id, name, date}], pot:{red, green}, greens, rounds, order, stage, turn, drawn, phase}
// Zettel im Topf: {text, by}. stage 0 = Green Flag, 1 bis rounds = Red Flags.
function newDate(g){
  const used = g.players.map(p => p.date?.name), free = NAMES.filter(n => !used.includes(n));
  return {name:free[rnd(free.length)], age:21 + rnd(19), look:rnd(1e6), green:[], flags:[], out:false};
}
const byId = (g, id) => g.players.find(p => p.id === id);
const current = g => byId(g, g.order[g.turn]);
const missing = (g, red, green) => ({red:Math.max(0, g.players.length * g.rounds - red), green:g.greens ? Math.max(0, g.players.length - green) : 0});
function missingText(m){
  const l = [m.red && `${m.red} Red Flag${m.red > 1 ? 's' : ''}`, m.green && `${m.green} Green Flag${m.green > 1 ? 's' : ''}`].filter(Boolean);
  return l.length ? `Es ${m.red + m.green > 1 ? 'fehlen' : 'fehlt'} noch ${l.join(' und ')}.` : '';
}
function startDraw(g){
  for (const p of g.players) Object.assign(p.date, {green:[], flags:[], out:false});
  Object.assign(g, {phase:'draw', order:g.players.map(p => p.id), stage:g.greens ? 0 : 1, turn:0, drawn:false, votes:{}});
}
function drawFlag(g){
  if (g.drawn) return;
  const p = current(g), k = g.stage ? 'red' : 'green', pot = g.pot[k];
  const others = pot.map((f, i) => i).filter(i => pot[i].by !== p.id);     // möglichst keinen eigenen Zettel ziehen
  const i = others.length ? others[rnd(others.length)] : rnd(pot.length);
  p.date[g.stage ? 'flags' : 'green'].push(pot.splice(i, 1)[0].text);
  g.drawn = true;
}
function advance(g){
  g.drawn = false;
  do {
    if (++g.turn >= g.order.length) { g.turn = 0; g.stage++; }
    if (g.stage > g.rounds) { g.phase = 'gallery'; g.turn = 0; return; }
  } while (current(g).date.out);
}
function stepOut(g){ current(g).date.out = true; advance(g); }
// Wer will wen daten? Beim eigenen Date zählt, ob man bis zum Schluss dabeigeblieben ist.
const verdicts = (g, owner) => g.players.filter(p => p === owner || owner.id in (g.votes[p.id] || {})).map(p => ({id:p.id, name:p.name, yes:p === owner ? !owner.date.out : g.votes[p.id][owner.id]}));

// ---- Darstellung ----
function swap(html){                              // neu zeichnen, ohne den Tastaturfokus zu verlieren
  const f = document.activeElement?.closest?.('[data-a]'), d = f && {...f.dataset};
  app.innerHTML = html;
  if (d) [...app.querySelectorAll('[data-a]')].find(x => Object.keys(d).every(k => x.dataset[k] === d[k]))?.focus({preventScroll:true});
}
const small = n => face(n).replace('0 0 520 230', '150 10 220 220');
const status = p => p.date.out ? `${esc(p.name)} ist raus` : `Das Date von ${esc(p.name)}`;
const flagRows = (d, isNew) => [...d.green.map(t => [GREEN, t]), ...d.flags.map(t => [FLAG, t])].map(([i, t], n, l) => `<li class="${isNew && n === l.length - 1 ? 'new' : ''}">${i}<span>${esc(t)}</span></li>`).join('');
const mini = (p, extra = '') => `<article class="paper mini ${p.date.out ? 'gone' : ''}"><div class="row">${small(p.date.look)}<div><h3>${esc(p.date.name)}, ${p.date.age}</h3><p class="small">${status(p)}</p></div></div><ul class="flags">${flagRows(p.date)}</ul>${extra}</article>`;
function stageView(p, o){                         // große Karte der Person, die gerade dran ist
  const d = p.date, open = o.rounds - d.flags.length;
  return `<h2>${o.mine ? 'Du bist dran' : `${esc(p.name)} ist dran`}</h2><p>${o.stage ? `Red Flag ${o.stage} von höchstens ${o.rounds}` : 'Zuerst zieht jeder eine Green Flag'}</p>
    <article class="paper card">${face(d.look)}<div class="in"><h2>${esc(d.name)}, ${d.age}</h2><p>${status(p)}</p><ul class="flags">${flagRows(d, o.isNew)}${o.stage || d.green.length ? '' : '<li class="off"><span>Green Flag</span></li>'}${Array.from({length:open}, (_, i) => `<li class="off"><span>Red Flag ${d.flags.length + i + 1}</span></li>`).join('')}</ul></div></article>`;
}
const drawButtons = g => !g.drawn
  ? `<button class="wide" data-a="draw">${g.stage ? 'Red Flag ziehen' : 'Green Flag ziehen'}</button>${g.stage ? '<button class="light wide" data-a="out">Aussteigen</button>' : ''}`
  : `<button class="wide" data-a="pass">${g.stage ? 'Ich bleibe dabei' : 'Weiter'}</button>${g.stage ? '<button class="light wide" data-a="out">Aussteigen</button>' : ''}`;
const gallery = l => l.length ? `<h2 style="margin-top:18px">Galerie</h2>${l.map(p => mini(p)).join('')}` : '';

// Auswahl im Formular
const seg = (k, l, now) => `<div class="seg">${l.map(n => `<button type="button" data-a="set" data-k="${k}" data-n="${n}" aria-pressed="${now === n}">${n || 'Keine'}</button>`).join('')}</div>`;
const settings = v => `<fieldset><legend>Red Flags pro Person</legend>${seg('per', [3,5,10,15], v.per)}</fieldset>
  <fieldset><legend>Green Flags pro Person</legend>${seg('greens', [0,1,3,5], v.greens)}</fieldset>
  <fieldset><legend>Höchstens so viele Red Flags pro Profil</legend>${seg('rounds', [3,4,5], v.rounds)}</fieldset>`;

// Zettel schreiben: ein Feld, umschaltbar zwischen Red und Green Flags
let kind = 'red';
const dateBox = d => `<div class="paper row">${small(d.look)}<div><p class="small">Dein Date</p><h3>${esc(d.name)}, ${d.age}</h3></div><button class="light" data-a="reroll">Neu würfeln</button></div>`;
const writeBox = () => `<div id="date"></div><div class="paper stack"><h2 id="h"></h2><div class="seg kind" id="kinds"></div>
  <form id="f" class="stack"><label><span id="q"></span><input id="txt" maxlength="120" autocomplete="off"></label><button>Zettel einwerfen</button></form>
  <ul class="notes" id="notes"></ul></div>`;
function patchWrite(mine, max, date){                  // mine und max: {red, green}
  $('#date').innerHTML = dateBox(date);
  const full = k => mine[k].length >= max[k];
  if (full(kind)) kind = !full('red') ? 'red' : !full('green') ? 'green' : kind;
  const all = full('red') && full('green'), g = kind === 'green';
  $('#h').textContent = all ? 'Alle Zettel sind drin' : g ? 'Schreib eine Green Flag' : 'Schreib eine Red Flag';
  $('#q').textContent = g ? 'Was wäre für dich ein Pluspunkt?' : 'Was würde dich abschrecken?';
  $('#txt').placeholder = g ? 'Kocht jeden Sonntag für alle' : 'Hat zu viel Kontakt mit dem Ex';
  $('#f').hidden = all; $('#kinds').hidden = !max.green;
  $('#kinds').innerHTML = [['red','Red Flags'],['green','Green Flags']].map(([k, t]) => `<button type="button" class="${k[0]}" data-a="kind" data-k="${k}" aria-pressed="${!all && kind === k}" ${full(k) ? 'disabled' : ''}><b>${t}</b>${mine[k].length} von ${max[k]}</button>`).join('');
  $('#notes').innerHTML = ['red','green'].flatMap(k => mine[k].map((f, i) => `<li>${k === 'red' ? FLAG : GREEN}<span>${esc(f.text ?? f)}</span><button data-a="del" data-k="${k}" data-i="${i}" data-id="${esc(f.id ?? '')}">Löschen</button></li>`).reverse()).join('');
  return all;
}

// Auswertung. people = [{name, date, votes:[{name, yes}]}]
function endHtml(people, buttons){
  const yes = p => p.votes.filter(v => v.yes).length, rate = p => yes(p) / (p.votes.length || 1);
  const list = [...people].sort((a, b) => rate(b) - rate(a)), best = list[0];
  const tops = list.filter(p => rate(p) === rate(best)).map(p => esc(p.date.name));
  const title = !best || !yes(best) ? 'Niemand bekommt ein Date' : tops.length === 1 ? `${tops[0]} bekommt am ehesten ein Date`
    : tops.length < 4 ? `${tops.slice(0, -1).join(', ')} und ${tops.at(-1)} liegen vorn` : `${tops.length} Profile liegen gleichauf vorn`;
  const names = (p, y) => p.votes.filter(v => v.yes === y).map(v => esc(v.name)).join(', ') || 'Niemand';
  return `<div class="stack"><h2>${title}</h2>${list.map(p => mini(p, `<div class="res"><div><strong>${yes(p)}</strong><b>Daten</b><p>${names(p, true)}</p></div><div><strong>${p.votes.length - yes(p)}</strong><b>Nicht daten</b><p>${names(p, false)}</p></div></div>`)).join('')}
    <div class="stack" style="margin-top:10px">${buttons}</div></div>`;
}
