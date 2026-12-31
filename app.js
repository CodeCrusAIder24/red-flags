// Oberfläche: jeder am eigenen Handy
{
let me = store.get('redflag-ich3');               // {code, token}
let S = null, ver = 0, step = '', drawn = '', lastTurn = '', myLook = '', busy = false, epoch = 0, failed = 0;
const opt = {per:3, greens:1, rounds:3, keep:1};
const url = new URLSearchParams(location.search).get('raum')?.toUpperCase().slice(0, 5) || '';

let lock = null;
async function awake(){ try { if (me && !document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch {} }

function take(r){
  if (r.gone) { closeGuest(); stopHost(); me = S = null; ver = 0; drawn = ''; store.set('redflag-ich3', null); lock?.release?.(); home(); if (r.error) say(r.error); return; }
  if (r.error) return say(r.error);
  if (r.state) { S = r.state; ver = r.v; step = r.step; draw(); }
}
const online = ok => { failed = ok ? 0 : failed + 1; const o = $('#off'); if (o) o.hidden = failed < 2; };
async function act(name, extra = {}){
  if (busy || !me) return false;
  busy = true; epoch++;
  try { const r = await api({do:name, ...me, ...extra}, 3); online(true); take(r); return !r.error; }
  catch { online(false); say('Keine Verbindung zum Host. Versuch es noch einmal.'); return false; }
  finally { busy = false; epoch++; }
}
async function poll(){
  if (me && !busy && !document.hidden) {
    const e = epoch;
    try { const r = await api({do:'state', ...me, v:ver}); if (e === epoch) { online(true); take(r); } }
    catch { if (e === epoch) online(false); }
  }
  setTimeout(poll, 1200);
}
async function enter(create, name, code){
  if (busy) return;
  busy = true; epoch++;
  const b = $('#f button:not([type=button])'), t = b.textContent; b.disabled = true; b.textContent = 'Verbinde …';
  try {
    const r = create ? await startHost({name, ...opt}) : await api({do:'join', name, code}, 4);
    if (r.error) return say(r.error);
    me = {code:r.code, token:r.token}; store.set('redflag-ich3', me); ver = 0; drawn = ''; kind = 'red';
    history.replaceState(null, '', location.pathname);
    take(await api({do:'state', ...me}, 2)); awake();
  } catch (e) {
    if (e instanceof Fail) say(e.message);
    else say(create ? 'Der Raum konnte nicht geöffnet werden. Prüf deine Internetverbindung.' : 'Raum nicht erreichbar. Stimmt der Code? Der Host muss das Spiel gerade offen auf dem Bildschirm haben.');
  } finally { busy = false; epoch++; if (b.isConnected) { b.disabled = false; b.textContent = t; } }
}

function saved(){
  const c = store.get('redflag-sammlung'), n = c ? c.red.length + c.green.length : 0;
  return n ? `<fieldset><legend>Gesammelte Zettel (${n})</legend><div class="seg">${[[1,'Mitnehmen'],[0,'Leer anfangen']].map(([v, t]) => `<button type="button" data-a="set" data-k="keep" data-n="${v}" aria-pressed="${opt.keep === v}">${t}</button>`).join('')}</div><p class="small" style="margin-top:6px">Leer anfangen löscht die alte Sammlung.</p></fieldset>` : '';
}
function home(create = false){
  const name = $('#name')?.value || store.get('redflag-name') || '';
  app.innerHTML = `<div class="hero">${HERO}<h1>Red Flag</h1></div>
  <form class="paper stack" id="f"><label>Dein Name<input id="name" maxlength="20" autocomplete="nickname" required></label>
    ${create ? `${settings(opt)}${saved()}<button>Raum erstellen</button>` : '<label>Raumcode<input id="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><button>Beitreten</button>'}</form>
  <p class="center" style="margin-top:22px"><button class="plain" data-a="swap" data-n="${create ? '' : 1}">${create ? 'Ich habe einen Raumcode' : 'Neuen Raum erstellen'}</button></p>
  <p class="center"><a href="ein-handy.html">Alle an einem Handy spielen</a></p>`;
  $('#name').value = name;
  if (!create) $('#code').value = url;
  $('#f').onsubmit = e => { e.preventDefault(); const n = $('#name').value; store.set('redflag-name', n); enter(create, n, $('#code')?.value.trim().toUpperCase()); };
}

const head = () => `<div class="top"><b>${esc(S.code)}</b><button class="plain" data-a="leave">${S.me.host ? 'Raum schließen' : 'Raum verlassen'}</button></div>
  <p id="off" class="paper" style="margin-bottom:22px" ${failed < 2 ? 'hidden' : ''}>Keine Verbindung zum Host. Er muss das Spiel offen auf dem Bildschirm haben. Ich versuche es weiter.</p>`;
const hostName = () => esc(S.players.find(p => p.host)?.name || 'Host');
const wait = t => `<p class="center">${t}</p>`;
const joinUrl = () => `${location.origin}${location.pathname}?raum=${S.code}`;

function draw(){
  if (S.phase === 'write') return drawWrite();
  if (S.phase === 'end') { const fresh = drawn !== 'end'; drawn = 'end'; swap(head() + endHtml(S.history, S.me.host ? '<button data-a="again">Neues Spiel mit größerem Topf</button>' : wait(`${hostName()} kann ein neues Spiel starten.`))); if (fresh) scrollTo(0, 0); return; }
  if (!drawn.startsWith('draw')) {                 // Eingabefeld bleibt stehen, nur die Teile darum werden erneuert
    app.innerHTML = `<div id="top"></div><div class="stack"><div id="live" class="stack"></div>${addBox()}<div id="rest" class="stack"></div></div>`;
    $('#add').onsubmit = async e => {
      e.preventDefault(); const i = $('#more'), text = i.value.trim(); if (!text) return i.focus();
      if (await act('more', {text, kind:e.submitter?.dataset.k || 'red'})) { if (i.value.trim() === text) i.value = ''; say('Ist im Topf.'); }
    };
    myLook = '';
  }
  const fresh = drawn !== 'draw' + S.turn, mine = S.turn === S.me.id, typing = document.activeElement?.id === 'more'; drawn = 'draw' + S.turn;
  swap(head(), $('#top')); swap(liveView(mine), $('#live'));
  const now = S.players.filter(x => x.date && x.id !== S.turn).sort((a, b) => (b.id === S.me.id) - (a.id === S.me.id));
  swap(gallery(now, S.history) + (S.me.host ? '<button class="plain" data-a="finish">Spiel jetzt beenden</button>' : ''), $('#rest'));
  const look = S.myDate.name + S.myDate.look;
  if (myLook && look !== myLook) say(`Dein neues Date: ${S.myDate.name}, ${S.myDate.age}`);
  myLook = look;
  if (fresh) { if (!typing) scrollTo(0, 0); if (mine) try { navigator.vibrate?.(80); } catch {} }
}
function drawWrite(){
  if (drawn !== 'write') {
    drawn = 'write';
    app.innerHTML = `${head()}<div class="stack">${writeBox()}<div id="hostBox" class="stack" style="margin-top:10px"></div>
      <div class="paper stack"><div><p>Raumcode</p><p class="big" style="font-size:48px">${esc(S.code)}</p></div><button class="light" data-a="share">Einladung teilen</button>
      <p class="small" id="link" hidden style="overflow-wrap:anywhere">${esc(joinUrl())}</p><ul class="who" id="who"></ul></div></div>`;
    $('#f').onsubmit = async e => {
      e.preventDefault(); const i = $('#txt'), text = i.value.trim(); if (!text) return i.focus();
      if (await act('flag', {text, kind}) && i.value.trim() === text) i.value = '';
      if (!$('#f')?.hidden) i.focus();
    };
    scrollTo(0, 0);
  }
  patchWrite(S.mine, {red:S.per, green:S.greens}, S.myDate);
  const need = S.per + S.greens, has = p => Math.min(p.red, S.per) + Math.min(p.green, S.greens);
  $('#who').innerHTML = S.players.map(p => `<li><span>${esc(p.name)}${p.host ? ' (Host)' : ''}</span><span>${has(p) >= need ? `Bereit, ${p.red + p.green} Zettel` : `${has(p)} von ${need}`}</span>${S.me.host && !p.host ? `<button data-a="kick" data-id="${esc(p.id)}" aria-label="${esc(p.name)} entfernen">Entfernen</button>` : ''}</li>`).join('');
  const lack = lackText(S.players.length, S.totalRed), have = `Im Topf: ${count(S.totalRed, 'Red Flag')} und ${count(S.totalGreen, 'Green Flag')}. ${lack}`;
  $('#hostBox').innerHTML = S.me.host ? `<p>${have}</p><button data-a="start" ${lack ? 'disabled' : ''}>${S.players.every(p => has(p) >= need) ? 'Einsammeln und starten' : 'Jetzt schon starten'}</button>` : `<p>${have} ${hostName()} startet das Spiel.</p>`;
}
function liveView(mine){
  const p = byId(S, S.turn), isNew = !!S.drawn && lastTurn !== step; lastTurn = step;
  const below = mine ? drawButtons(S, S.kind, p.date.flags.length) : `${wait(S.drawn && S.kind === 'red' ? `Bleibt ${esc(p.name)} dabei?` : `${esc(p.name)} ist am Zug.`)}${S.me.host ? `<button class="plain" data-a="${S.drawn ? 'pass' : 'draw'}">Für ${esc(p.name)} weitermachen</button>` : ''}`;
  return `${stageView(p, {mine, kind:S.kind, rounds:S.rounds, left:S.left, isNew})}<div class="stack" style="margin:10px 0">${below}</div>`;
}

let sure = '', sureTimer;
const local = {
  swap: d => home(!!d.n),
  set(d){ opt[d.k] = +d.n; for (const b of document.querySelectorAll(`[data-k="${d.k}"]`)) b.setAttribute('aria-pressed', +b.dataset.n === opt[d.k]); },
  kind(d){ kind = d.k; patchWrite(S.mine, {red:S.per, green:S.greens}, S.myDate); $('#txt').focus(); },
  async share(){
    const u = joinUrl();
    try { if (navigator.share) return await navigator.share({title:'Red Flag', text:`Spiel mit! Raumcode: ${S.code}`, url:u}); await navigator.clipboard.writeText(u); say('Link kopiert.'); }
    catch (e) { if (e.name !== 'AbortError') $('#link').hidden = false; }
  }
};
app.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const d = b.dataset, a = d.a;
  awake();
  if (local[a]) return local[a](d);
  if (a === 'leave' || a === 'kick' || a === 'finish') {
    const k = a + (d.id || '');
    if (sure !== k) { sure = k; clearTimeout(sureTimer); sureTimer = setTimeout(() => sure = '', 4000);
      return say(a === 'finish' ? 'Tipp noch einmal, um das Spiel zu beenden.' : a === 'kick' ? 'Tipp noch einmal, um die Person zu entfernen.' : S.me.host ? 'Tipp noch einmal. Das Spiel endet dann für alle.' : 'Tipp noch einmal, um den Raum zu verlassen.'); }
    sure = '';
  }
  act(a, {id:d.id, at:step});
});
document.addEventListener('visibilitychange', awake);

if (me && url && url !== me.code && room?.code !== me.code) me = null;
if (me) app.innerHTML = `<div class="hero">${HERO}<h1>Red Flag</h1></div><p>Verbinde mit Raum ${esc(me.code)} …</p><p><button class="plain" data-a="forget">Abbrechen</button></p>`;
else home();
local.forget = () => { me = null; store.set('redflag-ich3', null); closeGuest(); home(); };
poll();
}
