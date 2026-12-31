// Prüft einzeln, welche Verbindungswege in diesem Netz funktionieren
{
const row = name => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = name; b.textContent = '…'; li.append(a, b); document.querySelector('#l').append(li); const t = Date.now(); let end = false;
  const f = x => { if (!end) { end = true; b.textContent = `${x} (${((Date.now() - t) / 1000).toFixed(1)} s)`; } }; setTimeout(() => f('Zeit abgelaufen'), 15000); return f; };
for (const url of ['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt','wss://test.mosquitto.org:8081/mqtt']) {
  const f = row(url.split('/')[2]), id = 'rf' + Math.random().toString(36).slice(2), topic = 'rfparty-test/' + id;
  try {
    const c = new Paho.Client(url, id);
    c.onMessageArrived = () => { f('OK'); c.disconnect(); };
    c.connect({timeout:12, onFailure:e => f('Fehler ' + e.errorCode + ' ' + (e.errorMessage || '')), onSuccess:() => c.subscribe(topic, {onSuccess:() => { const m = new Paho.Message('x'); m.destinationName = topic; c.send(m); }})});
  } catch (e) { f('Fehler ' + e.message); }
}
for (const [name, policy] of [['Direkt (PeerJS)','all'],['PeerJS-Relais','relay']]) {
  const f = row(name), o = {config:{...new Peer().options.config, iceTransportPolicy:policy}}, a = new Peer(o);
  a.on('error', e => f('Fehler A ' + e.type));
  a.on('open', id => { const b = new Peer(o); b.on('error', e => f('Fehler B ' + e.type)); b.on('open', () => { const c = b.connect(id); c.on('open', () => c.send('x')); }); });
  a.on('connection', c => c.on('data', () => f('OK')));
}
}
