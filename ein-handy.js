// Alle an einem Handy: Zettel schreiben, weitergeben, zusammen aufdecken
{
const KEY = 'redflag-1', V = 5;
let G = {v:V, phase:'setup', per:3, greens:1, rounds:3, players:[], turn:0, all:emptyPot(), pot:emptyPot(), mine:emptyPot(), order:[], drawn:false, moves:0, opening:0, history:[]};
const keep = () => store.set(KEY, G);
const max = () => ({red:G.per, green:G.greens});
const head = () => '<div class="top"><b style="letter-spacing:0">Red Flag</b><button class="plain" data-a="quit">Spiel abbrechen</button></div>';
const views = {
  setup: () => `<div class="hero">${HERO}<h1>Red Flag</h1></div><div class="stack">
    <div class="paper stack"><form id="f" class="stack"><label for="txt">Wer spielt mit?</label><div class="add"><input id="txt" maxlength="20" autocomplete="off" placeholder="Name"><button>Dazu</button></div></form>
      <ul class="who">${G.players.map((p, i) => `<li><span>${esc(p.name)}</span><button data-a="drop" data-i="${i}" aria-label="${esc(p.name)} entfernen">Entfernen</button></li>`).join('')}</ul>${settings(G)}</div>
    ${G.all.red.length + G.all.green.length ? `<p>In der Sammlung: ${count(G.all.red.length, 'Red Flag')} und ${count(G.all.green.length, 'Green Flag')}. <button class="plain" data-a="clear">Sammlung leeren</button></p>` : ''}
    <button data-a="begin" style="margin-top:10px" ${G.players.length > 1 ? '' : 'disabled'}>${G.players.length > 1 ? 'Zettel schreiben' : 'Mindestens 2 Personen eintragen'}</button>
    ${lackText(G.players.length, G.all.red.length) ? '' : '<button class="light" data-a="mix">Gleich mit der Sammlung spielen</button>'}
    ${location.pathname.endsWith('/ein-handy.html') ? '<p class="center"><a href="index.html">Jeder am eigenen Handy spielen</a></p>' : ''}</div>`,
  pass: () => `${head()}<div class="pass"><h2>Gib das Handy an ${esc(G.players[G.turn].name)}</h2><p>Die anderen schauen weg.</p><button data-a="ready">Ich bin ${esc(G.players[G.turn].name)}</button></div>`,
  write: () => `${head()}<div class="stack">${writeBox()}<button data-a="done" id="done" style="margin-top:10px"></button></div>`,
  pot(){
    const lack = lackText(G.players.length, G.all.red.length);
    return `${head()}<div class="pass"><h2>${lack ? 'Zu wenige Zettel' : 'Alle Zettel sind eingesammelt'}</h2>
    <p>Im Topf: ${count(G.all.red.length, 'Red Flag')} und ${count(G.all.green.length, 'Green Flag')}. ${lack || 'Legt das Handy in die Mitte.'}</p>
    <button data-a="${lack ? 'begin' : 'mix'}">${lack ? 'Noch mehr schreiben' : 'Reihum ziehen'}</button></div>`; },
  draw(fresh){
    const p = current(G), kind = nextKind(G);
    return `${head()}<div class="stack">${stageView(p, {kind, rounds:G.rounds, left:G.pot.red.length, isNew:fresh})}<div class="stack" style="margin:10px 0">${drawButtons(G, kind, p.date.flags.length)}</div>${addBox()}${gallery(G.players.filter(x => x !== p), G.history)}<button class="plain" data-a="finish">Spiel jetzt beenden</button></div>`;
  },
  end: () => endHtml(G.history, '<button data-a="again">Neues Spiel mit größerem Topf</button>')
};
function patch(){
  const all = patchWrite(G.mine, max(), G.players[G.turn].date), d = $('#done');
  d.disabled = !G.mine.red.length && !G.mine.green.length; d.className = all ? '' : 'light'; d.textContent = all ? 'Fertig' : 'Früher fertig';
  return all;
}
function draw(fresh = false, top = true){ keep(); const t = $('#more')?.value; swap(views[G.phase](fresh)); if (t && $('#more')) $('#more').value = t; if (G.phase === 'write') patch(); if (top) scrollTo(0, 0); }
app.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'add') {
    const i = $('#more'), t = clean(i.value, 120), k = e.submitter?.dataset.k || 'red';
    if (!t) return i.focus();
    if (!collect(G, k, t, '')) return say('Den Zettel gibt es schon.');
    if (k === 'red' || G.greens) G.pot[k].push({text:t, by:''});
    i.value = ''; draw(false, false); return say('Ist im Topf.');
  }
  const i = $('#txt'), t = clean(i.value, G.phase === 'setup' ? 20 : 120);
  if (!t) return i.focus();
  if (G.phase === 'setup') {
    if (G.players.some(p => p.name.toLowerCase() === t.toLowerCase())) return say('Den Namen gibt es schon.');
    if (G.players.length >= 20) return say('Mehr als 20 Personen gehen nicht.');
    add(t); draw(false, false); $('#txt').focus();
  } else { G.mine[kind].push(t); i.value = ''; if (!patch()) i.focus(); keep(); }
});
const add = name => { G.players.push({id:'p' + Date.now().toString(36) + rnd(1e6), name, date:newDate(G)}); };
let sure = {};
const go = {
  set(d){ G[d.k] = +d.n; const v = $('#txt').value; draw(false, false); $('#txt').value = v; },
  drop(d){ G.players.splice(+d.i, 1); draw(false, false); },
  begin(){ G.turn = 0; G.mine = {red:[], green:[]}; G.phase = 'pass'; draw(); },
  ready(){ kind = 'red'; G.phase = 'write'; draw(); $('#txt').focus(); },
  kind(d){ kind = d.k; patch(); $('#txt').focus(); },
  del(d){ G.mine[d.k].splice(+d.i, 1); patch(); keep(); },
  done(){
    if (!$('#f').hidden && $('#txt').value.trim()) return say('Da steht noch ein Zettel im Feld. Wirf ihn ein oder lösch den Text.');
    for (const k of ['red','green']) for (const t of G.mine[k]) collect(G, k, t, G.players[G.turn].id);
    G.mine = {red:[], green:[]}; G.turn++; G.phase = G.turn < G.players.length ? 'pass' : 'pot'; draw(); },
  reroll(){ const p = G.players[G.turn]; p.date = newDate(G); patch(); keep(); },
  mix(){ startDraw(G); draw(); },
  draw(){ drawFlag(G); draw(true, false); },
  pass(){ next(stay); },
  out(){ next(stepOut); },
  clear(){ if (twice('Tipp noch einmal, um alle gesammelten Zettel zu löschen.')) { G.all = emptyPot(); draw(false, false); } },
  finish(){ if (twice('Tipp noch einmal, um das Spiel zu beenden.')) { endGame(G); draw(); } },
  again(){ for (const p of G.players) p.date = newDate(G); G.phase = 'setup'; draw(); },
  quit(){ if (twice('Tipp noch einmal, um abzubrechen. Die Sammlung bleibt erhalten.')) { Object.assign(G, {phase:'setup', mine:emptyPot()}); draw(); } }
};
function next(step){                              // Zug beenden; neues Date kurz ansagen
  const p = current(G), old = p.date; step(G); draw();
  if (p.date !== old && G.phase === 'draw') say(`Neues Date für ${p.name}: ${p.date.name}, ${p.date.age}`);
}
function twice(t){ if (sure.t === t && Date.now() - sure.at < 4000) { sure = {}; return true; } sure = {t, at:Date.now()}; say(t); return false; }
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) go[b.dataset.a](b.dataset); });

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({G, kind, t:$('#txt')?.value || ''}));
function start(d){
  const s = d?.G || store.get(KEY);
  if (s?.v === 4) Object.assign(s, {v:V, per:3, greens:Math.min(s.greens, 1)});
  if (s?.v === V && views[s.phase]) G = {...G, ...s};
  else if (Array.isArray(s?.players)) { for (const n of s.players) add(clean(n?.name ?? n, 20)); for (const k of ['red','green']) for (const f of s.pot?.[k] || []) if (f?.text) collect(G, k, f.text, ''); }   // aus älteren Ständen Namen und Zettel übernehmen
  if (G.phase === 'write' && !d?.G) G.phase = 'pass';             // nach Neuladen keine Zettel offen zeigen
  if (d?.kind === 'green') kind = 'green';
  draw(); if (d?.t && $('#txt')) $('#txt').value = d.t;
}
hot?.ready ? hot.ready(start) : start(hot?.data);
}
