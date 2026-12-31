// Oberfläche: jeder am eigenen Handy
{
let me = store.get('redflag-ich2');               // {code, token}
let S = null, ver = 0, step = '', drawn = '', lastTurn = '', busy = false, epoch = 0, failed = 0;
const opt = {per:5, greens:3, rounds:3};
const url = new URLSearchParams(location.search).get('raum')?.toUpperCase().slice(0, 5) || '';

let lock = null;
async function awake(){ try { if (me && !document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch {} }

function take(r){
  if (r.gone) { closeGuest(); stopHost(); me = S = null; ver = 0; drawn = ''; store.set('redflag-ich2', null); lock?.release?.(); home(); if (r.error) say(r.error); return; }
  if (r.error) return say(r.error);
  if (r.state) { S = r.state; ver = r.v; step = r.step; draw(); }
}
const online = ok => { failed = ok ? 0 : failed + 1; const o = $('#off'); if (o) o.hidden = failed < 2; };
async function act(name, extra = {}){
  if (busy || !me) return false;
  busy = true; epoch++;
  try { const r = await api({do:name, ...me, ...extra}); online(true); take(r); return !r.error; }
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
    me = {code:r.code, token:r.token}; store.set('redflag-ich2', me); ver = 0; drawn = ''; kind = 'red';
    history.replaceState(null, '', location.pathname);
    take(await api({do:'state', ...me}, 2)); awake();
  } catch (e) {
    if (e instanceof Fail) say(e.message);
    else say(create ? 'Der Raum konnte nicht geöffnet werden. Prüf deine Internetverbindung.' : 'Raum nicht erreichbar. Stimmt der Code? Der Host muss das Spiel gerade offen auf dem Bildschirm haben.');
  } finally { busy = false; epoch++; if (b.isConnected) { b.disabled = false; b.textContent = t; } }
}

function home(create = false){
  const name = $('#name')?.value || store.get('redflag-name') || '';
  app.innerHTML = `<div class="hero">${HERO}<h1>Red Flag</h1></div>
  <form class="paper stack" id="f"><label>Dein Name<input id="name" maxlength="20" autocomplete="nickname" required></label>
    ${create ? `${settings(opt)}<button>Raum erstellen</button>` : '<label>Raumcode<input id="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><button>Beitreten</button>'}</form>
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
  const fresh = drawn !== S.phase + S.turn, myTurn = S.turn === S.me.id; drawn = S.phase + S.turn;
  swap(head() + ({draw:drawView, gallery:galleryView, end:() => endHtml(S.players.filter(p => p.votes), S.me.host ? '<button data-a="again">Neues Spiel</button>' : wait(`${hostName()} kann ein neues Spiel starten.`))})[S.phase]());
  if (fresh) { scrollTo(0, 0); if (myTurn) try { navigator.vibrate?.(80); } catch {} }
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
  const need = S.per + S.greens;
  $('#who').innerHTML = S.players.map(p => `<li><span>${esc(p.name)}${p.host ? ' (Host)' : ''}</span><span>${p.red + p.green} von ${need}</span>${S.me.host && !p.host ? `<button data-a="kick" data-id="${esc(p.id)}" aria-label="${esc(p.name)} entfernen">Entfernen</button>` : ''}</li>`).join('');
  const lack = S.players.length < 2 ? 'Es fehlt noch mindestens eine Person.' : missingText(missing(S, S.totalRed, S.totalGreen));
  const have = `Im Topf: ${S.totalRed} Red Flags${S.greens || S.totalGreen ? ` und ${S.totalGreen} Green Flags` : ''}. ${lack}`;
  $('#hostBox').innerHTML = S.me.host ? `<p>${have}</p><button data-a="start" ${lack ? 'disabled' : ''}>${S.players.every(p => p.red + p.green >= need) ? 'Einsammeln und starten' : 'Jetzt schon einsammeln'}</button>` : `<p>${have} ${hostName()} startet das Spiel.</p>`;
}
function drawView(){
  const p = byId(S, S.turn), mine = p.id === S.me.id, key = `${S.stage}-${S.turn}-${S.drawn}`, isNew = S.drawn && lastTurn !== key; lastTurn = key;
  const rest = S.players.filter(x => x.date && x !== p).sort((a, b) => (b.id === S.me.id) - (a.id === S.me.id));
  const below = mine ? drawButtons(S) : `${wait(S.drawn && S.stage ? `Bleibt ${esc(p.name)} dabei?` : `${esc(p.name)} zieht gleich.`)}${S.me.host ? `<button class="plain" data-a="${S.drawn ? 'pass' : 'draw'}">Für ${esc(p.name)} weitermachen</button>` : ''}`;
  return `<div class="stack">${stageView(p, {mine, stage:S.stage, rounds:S.rounds, isNew})}<div class="stack" style="margin-top:10px">${below}</div>${gallery(rest)}</div>`;
}
function galleryView(){
  const n = S.players.filter(p => p.voted).length, all = S.players.filter(p => p.date);
  const box = p => p.id === S.me.id ? `<p style="margin-top:12px"><b>${p.date.out ? 'Dein Date. Du bist ausgestiegen.' : 'Dein Date. Du bist dabeigeblieben.'}</b></p>`
    : `<div class="duo"><button data-a="vote" data-id="${esc(p.id)}" data-y="1" aria-pressed="${S.myVotes[p.id] === true}">Daten</button><button data-a="vote" data-id="${esc(p.id)}" data-y="" aria-pressed="${S.myVotes[p.id] === false}">Nicht daten</button></div>`;
  return `<div class="stack"><h2>Wen würdest du daten?</h2>${all.map(p => mini(p, box(p))).join('')}${wait(`${n} von ${S.players.length} sind fertig.`)}${S.me.host ? '<button class="plain" data-a="finish">Ohne die anderen auflösen</button>' : ''}</div>`;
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
  if (a === 'leave' || a === 'kick') {
    const k = a + (d.id || '');
    if (sure !== k) { sure = k; clearTimeout(sureTimer); sureTimer = setTimeout(() => sure = '', 4000);
      return say(a === 'kick' ? 'Tipp noch einmal, um die Person zu entfernen.' : S.me.host ? 'Tipp noch einmal. Das Spiel endet dann für alle.' : 'Tipp noch einmal, um den Raum zu verlassen.'); }
    sure = '';
  }
  act(a, {id:d.id, at:step, yes:!!d.y});
});
document.addEventListener('visibilitychange', awake);

if (me && url && url !== me.code && room?.code !== me.code) me = null;
if (me) app.innerHTML = `<div class="hero">${HERO}<h1>Red Flag</h1></div><p>Verbinde mit Raum ${esc(me.code)} …</p><p><button class="plain" data-a="forget">Abbrechen</button></p>`;
else home();
local.forget = () => { me = null; store.set('redflag-ich2', null); closeGuest(); home(); };
poll();
}
