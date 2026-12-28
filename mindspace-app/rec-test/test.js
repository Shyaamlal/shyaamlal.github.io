// Does a recording survive in a home-screen web app on a real iPhone? (PRD P1, P2.) Every 2 seconds of sound is saved on the phone at once.
// "Ran" is how long the page itself was awake and recording; "heard" is how much sound can be played afterwards. Nothing leaves the phone.
const $ = id => document.getElementById(id), db = new Promise((ok, no) => { const r = indexedDB.open('rec-test', 1); r.onupgradeneeded = () => { r.result.createObjectStore('runs', { keyPath: 'id' }); r.result.createObjectStore('bits', { autoIncrement: true }).createIndex('run', 'run'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (s, mode, f) => { const t = (await db).transaction(s, mode), q = f(t.objectStore(s)); return new Promise((ok, no) => { t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
const save = r => tx('runs', 'readwrite', s => s.put(r)), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
$('where').textContent = app ? 'Opened from the home screen: good.' : 'Opened in the browser. For the real test, tap Share, then Add to Home Screen, and open it from there.';
let run = null, rec = null, stream = null, beat = 0, lock = null, bits = Promise.resolve();
const event = (r, t) => { r.events.push(Math.round((Date.now() - r.start) / 100) / 10 + 's ' + t); save(r); };
async function start() {
  const tapped = Date.now(); $('rec').disabled = true;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { $('now').textContent = 'No microphone: ' + e.name; $('rec').disabled = false; return; }
  const r = run = { id: tapped, start: Date.now(), last: Date.now(), waited: Date.now() - tapped, what: $('what').value, app, asked: null, ended: '', events: [] };
  const type = ['audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)); rec = new MediaRecorder(stream, type ? { mimeType: type } : {}); r.type = rec.mimeType;
  await save(r); // the run is known before the first sound, so a closed app is noticed next time
  const me = rec; me.ondataavailable = e => { if (e.data.size) bits = bits.then(async () => { const buf = await e.data.arrayBuffer(); await tx('bits', 'readwrite', s => s.add({ run: r.id, buf })); }).catch(x => event(r, 'could not save: ' + x.name)); };
  me.onerror = e => event(r, 'recorder error ' + (e.error && e.error.name)); me.onstop = () => finish(r, r.ended || 'the phone stopped it');
  const tr = stream.getAudioTracks()[0]; tr.onmute = () => event(r, 'microphone silent'); tr.onunmute = () => event(r, 'microphone back'); tr.onended = () => event(r, 'microphone taken away');
  me.start(2000); r.start = r.last = Date.now(); beat = setInterval(() => { r.last = Date.now(); $('now').textContent = `Recording, ${Math.round((r.last - r.start) / 1000)} seconds`; if (r.last - (r.kept || 0) > 900) { r.kept = r.last; save(r); } }, 250);
  try { lock = await navigator.wakeLock.request('screen'); } catch { event(r, 'the screen may switch off'); }
  $('rec').textContent = 'Stop'; $('rec').className = 'on'; $('rec').disabled = false;
}
async function finish(r, how) { clearInterval(beat); r.ended = how; r.last = Date.now(); stream.getTracks().forEach(t => t.stop()); try { lock && lock.release(); } catch {} await bits; await save(r); run = rec = null; $('rec').textContent = 'Record'; $('rec').className = ''; $('now').textContent = how === 'you stopped it' ? 'Stopped.' : 'Recording stopped: ' + how + '.'; show(); }
$('rec').onclick = () => { if (rec && rec.state !== 'inactive') { run.ended = 'you stopped it'; rec.stop(); } else start(); };
document.addEventListener('visibilitychange', () => { if (run) event(run, document.hidden ? 'left the page' : 'came back, recorder ' + (rec && rec.state)); });
const heard = async blob => { try { const c = new OfflineAudioContext(1, 1, 44100); return (await c.decodeAudioData(await blob.arrayBuffer())).duration; } catch { return null; } };
async function show() {
  const runs = (await tx('runs', 'readonly', s => s.getAll())).filter(r => !run || r.id !== run.id), out = []; const items = [];
  for (const r of runs.reverse()) {
    if (!r.ended) { r.ended = 'the app was closed'; await save(r); }
    const parts = await tx('bits', 'readonly', s => s.index('run').getAll(r.id)), blob = new Blob(parts.map(p => p.buf), { type: r.type }), got = parts.length ? await heard(blob) : 0, ran = (r.last - r.start) / 1000;
    const text = `${r.what}: ran ${ran.toFixed(0)} s, heard ${got === null ? 'cannot be played' : got.toFixed(0) + ' s'}`, li = document.createElement('li'), p = document.createElement('p'), a = document.createElement('audio'); p.textContent = text + '. ' + r.ended[0].toUpperCase() + r.ended.slice(1) + '.'; a.controls = true; if (parts.length) a.src = URL.createObjectURL(blob);
    const q = document.createElement('p'); q.append('Did the phone ask about the microphone? '); for (const w of ['Yes', 'No']) { const b = document.createElement('button'); b.textContent = r.asked === w ? w + ' ✓' : w; b.onclick = async () => { r.asked = w; await save(r); show(); }; q.append(b, ' '); }
    li.append(p, a, q); items.push(li); out.push(`${text}; ended: ${r.ended}; asked: ${r.asked || '?'}; started after ${(r.waited / 1000).toFixed(1)} s; ${r.app ? 'home screen' : 'browser'}; ${r.type}; ${r.events.join(', ') || 'nothing else'}`);
  }
  $('list').replaceChildren(...items); const v = /OS (\d+_\d+)/.exec(navigator.userAgent); $('out').value = `${v ? 'iOS ' + v[1].replace('_', '.') : navigator.userAgent.slice(0, 80)}\n${out.join('\n')}`;
}
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('out').value); $('copy').textContent = 'Copied'; } catch { $('out').select(); } };
$('wipe').onclick = async () => { if (run || !confirm('Delete all the test recordings on this phone?')) return; await tx('runs', 'readwrite', s => s.clear()); await tx('bits', 'readwrite', s => s.clear()); show(); };
show();
