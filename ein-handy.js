// Alle an einem Handy: Zettel schreiben, weitergeben, zusammen aufdecken
{
const KEY = 'redflag-1', V = 3;
let G = {v:V, phase:'setup', per:5, greens:3, rounds:3, players:[], turn:0, pot:{red:[], green:[]}, mine:{red:[], green:[]}, order:[], stage:0, drawn:false, votes:{}};
const keep = () => store.set(KEY, G);
const max = () => ({red:G.per, green:G.greens});
const head = () => '<div class="top"><b style="letter-spacing:0">Red Flag</b><button class="plain" data-a="quit">Spiel abbrechen</button></div>';
const views = {
  setup: () => `<div class="hero">${HERO}<h1>Red Flag</h1></div><div class="stack">
    <div class="paper stack"><form id="f" class="stack"><label for="txt">Wer spielt mit?</label><div class="add"><input id="txt" maxlength="20" autocomplete="off" placeholder="Name"><button>Dazu</button></div></form>
      <ul class="who">${G.players.map((p, i) => `<li><span>${esc(p.name)}</span><button data-a="drop" data-i="${i}" aria-label="${esc(p.name)} entfernen">Entfernen</button></li>`).join('')}</ul>${settings(G)}</div>
    <button data-a="begin" style="margin-top:10px" ${G.players.length > 1 ? '' : 'disabled'}>${G.players.length > 1 ? 'Zettel schreiben' : 'Mindestens 2 Personen eintragen'}</button>
    ${location.pathname.endsWith('/ein-handy.html') ? '<p class="center"><a href="index.html">Jeder am eigenen Handy spielen</a></p>' : ''}</div>`,
  pass: () => `${head()}<div class="pass"><h2>Gib das Handy an ${esc(G.players[G.turn].name)}</h2><p>Die anderen schauen weg.</p><button data-a="ready">Ich bin ${esc(G.players[G.turn].name)}</button></div>`,
  write: () => `${head()}<div class="stack">${writeBox()}<button data-a="done" id="done" style="margin-top:10px"></button></div>`,
  pot(){
    const lack = missingText(missing(G, G.pot.red.length, G.pot.green.length));
    return `${head()}<div class="pass"><h2>${lack ? 'Zu wenige Zettel' : 'Alle Zettel sind eingesammelt'}</h2>
    <p>Im Topf: ${G.pot.red.length} Red Flags${G.pot.green.length ? ` und ${G.pot.green.length} Green Flags` : ''}. ${lack || 'Legt das Handy in die Mitte.'}</p>
    <button data-a="${lack ? 'begin' : 'mix'}">${lack ? 'Noch mehr schreiben' : 'Reihum ziehen'}</button></div>`; },
  draw(fresh){
    const p = current(G);
    return `${head()}<div class="stack">${stageView(p, {stage:G.stage, rounds:G.rounds, isNew:fresh})}<div class="stack" style="margin-top:10px">${drawButtons(G)}</div>${gallery(G.players.filter(x => x !== p))}</div>`;
  },
  gallery(){
    const open = G.players.some(p => G.players.some(o => o !== p && !(o.id in (G.votes[p.id] || {}))));
    const box = o => `<ul class="pick">${G.players.map(p => p === o ? `<li class="one"><span>${esc(p.name)}</span><span class="small">${o.date.out ? 'Ausgestiegen' : 'Dabeigeblieben'}</span></li>`
      : `<li><span>${esc(p.name)}</span>${[['1','Daten',true],['','Nicht daten',false]].map(([y, t, v]) => `<button data-a="vote" data-i="${esc(p.id)}" data-id="${esc(o.id)}" data-y="${y}" aria-pressed="${G.votes[p.id]?.[o.id] === v}">${t}</button>`).join('')}</li>`).join('')}</ul>`;
    return `${head()}<div class="stack"><h2>Wer würde wen daten?</h2>${G.players.map(o => mini(o, box(o))).join('')}<button data-a="finish" ${open ? 'disabled' : ''}>${open ? 'Es fehlen noch Antworten' : 'Zum Ergebnis'}</button></div>`;
  },
  end: () => endHtml(G.players.map(p => ({...p, votes:verdicts(G, p)})), '<button data-a="again">Neues Spiel</button>')
};
function patch(){
  const all = patchWrite(G.mine, max(), G.players[G.turn].date), d = $('#done');
  d.disabled = !G.mine.red.length && !G.mine.green.length; d.className = all ? '' : 'light'; d.textContent = all ? 'Fertig' : 'Früher fertig';
  return all;
}
function draw(fresh = false, top = true){ keep(); swap(views[G.phase](fresh)); if (G.phase === 'write') patch(); if (top) scrollTo(0, 0); }
app.addEventListener('submit', e => {
  e.preventDefault();
  const i = $('#txt'), t = clean(i.value, G.phase === 'setup' ? 20 : 120);
  if (!t) return i.focus();
  if (G.phase === 'setup') {
    if (G.players.some(p => p.name.toLowerCase() === t.toLowerCase())) return say('Den Namen gibt es schon.');
    if (G.players.length >= 20) return say('Mehr als 20 Personen gehen nicht.');
    add(t); draw(false, false); $('#txt').focus();
  } else { G.mine[kind].push(t); i.value = ''; if (!patch()) i.focus(); keep(); }
});
const add = name => { G.players.push({id:'p' + Date.now().toString(36) + rnd(1e6), name, date:newDate(G)}); };
let sure = 0;
const go = {
  set(d){ G[d.k] = +d.n; const v = $('#txt').value; draw(false, false); $('#txt').value = v; },
  drop(d){ G.players.splice(+d.i, 1); draw(false, false); },
  begin(){ G.turn = 0; G.mine = {red:[], green:[]}; G.phase = 'pass'; draw(); },
  ready(){ kind = 'red'; G.phase = 'write'; draw(); $('#txt').focus(); },
  kind(d){ kind = d.k; patch(); $('#txt').focus(); },
  del(d){ G.mine[d.k].splice(+d.i, 1); patch(); keep(); },
  done(){
    if (!$('#f').hidden && $('#txt').value.trim()) return say('Da steht noch ein Zettel im Feld. Wirf ihn ein oder lösch den Text.');
    for (const k of ['red','green']) G.pot[k].push(...G.mine[k].map(text => ({text, by:G.players[G.turn].id})));
    G.mine = {red:[], green:[]}; G.turn++; G.phase = G.turn < G.players.length ? 'pass' : 'pot'; draw(); },
  reroll(){ const p = G.players[G.turn]; p.date = newDate(G); patch(); keep(); },
  mix(){ startDraw(G); draw(); },
  draw(){ drawFlag(G); draw(true, false); },
  pass(){ advance(G); draw(); },
  out(){ stepOut(G); draw(); },
  vote(d){ (G.votes[d.i] ??= {})[d.id] = !!d.y; draw(false, false); },
  finish(){ G.phase = 'end'; draw(); },
  again(){ for (const p of G.players) p.date = newDate(G); G.phase = 'setup'; draw(); },
  quit(){ if (Date.now() - sure > 4000) { sure = Date.now(); return say('Tipp noch einmal. Alle Zettel gehen dabei verloren.'); }
    sure = 0; Object.assign(G, {phase:'setup', pot:{red:[], green:[]}, mine:{red:[], green:[]}}); draw(); }
};
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) go[b.dataset.a](b.dataset); });

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({G, kind, t:$('#txt')?.value || ''}));
function start(d){
  const s = d?.G || store.get(KEY);
  if (s?.v === V && views[s.phase]) G = {...G, ...s};
  else if (Array.isArray(s?.players)) for (const n of s.players) { if (typeof n === 'string') add(n); }   // aus älteren Ständen nur die Namen übernehmen
  if (G.phase === 'write' && !d?.G) G.phase = 'pass';             // nach Neuladen keine Zettel offen zeigen
  if (d?.kind === 'green') kind = 'green';
  draw(); if (d?.t && $('#txt')) $('#txt').value = d.t;
}
hot?.ready ? hot.ready(start) : start(hot?.data);
}
