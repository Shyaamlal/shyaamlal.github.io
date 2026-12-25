// The round button on the day page.
// With a server behind it that has an ElevenLabs key (for now only the laptop's, app/local), it records and the words land on today.
// Without one it starts a new line and opens the keyboard, which has its own microphone.
(() => {
  const el = (tag, props = {}, ...kids) => { const x = Object.assign(document.createElement(tag), props); x.append(...kids); return x; };
  const icon = d => { const s = el('span'); s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; return s.firstChild; };
  const MIC = '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>', PLUS = '<path d="M12 5v14M5 12h14"/>';
  const WHY = { nokey: "There's no ElevenLabs key yet.", key: "ElevenLabs didn't accept the key.", limit: 'The ElevenLabs account has reached its limit.', offline: "I couldn't reach ElevenLabs.", long: 'That recording is too long.', empty: "I didn't hear any words.", failed: "That didn't work." };

  const talk = el('button', { id: 'ms-talk', type: 'button', ariaLabel: 'New line' }, icon(PLUS)), note = el('div', { id: 'ms-note', hidden: true }); note.setAttribute('role', 'status');
  let hush; const say = (text, ms, ...buttons) => { clearTimeout(hush); note.replaceChildren(text, ...(buttons.length ? [el('br'), ...buttons] : [])); note.hidden = false; if (ms) hush = setTimeout(() => { note.hidden = true; }, ms); };

  let records = false;
  if (['localhost', '127.0.0.1'].includes(location.hostname)) fetch('/recorder').then(r => r.json()).then(x => { if (x.key) { records = true; talk.replaceChildren(icon(MIC)); talk.ariaLabel = 'Talk'; again(); } }).catch(() => {});

  // ---- a new line, and the keyboard ----
  function newLine() {
    const page = [...document.querySelectorAll('.ProseMirror')].find(e => { const r = e.getBoundingClientRect(); return r.width && r.left > -r.width / 2 && r.left < innerWidth / 2; }); if (!page) return;
    // The same as tapping under the last line. Must happen inside the tap, or the iPhone won't open the keyboard.
    page.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, clientX: 100, clientY: 1e6 }));
    if (!page.contains(document.activeElement) && document.activeElement !== page) { page.focus(); const s = getSelection(); s.selectAllChildren(page); s.collapseToEnd(); }
    const told = +localStorage.getItem('mindspace.demo.told') || 0;
    if (told < 3) { localStorage.setItem('mindspace.demo.told', told + 1); say('Type here. To talk, tap the microphone on your keyboard.', 5000); }
  }

  // ---- recordings: saved on this device first, deleted once the words are on the page ----
  const store = (mode, fn) => new Promise((ok, no) => {
    const open = indexedDB.open('mindspace.demo.recordings', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('r', { keyPath: 'id' }); open.onerror = () => no(open.error);
    open.onsuccess = () => { const tx = open.result.transaction('r', mode), q = fn(tx.objectStore('r')); tx.oncomplete = () => { open.result.close(); ok(q.result); }; tx.onabort = tx.onerror = () => { open.result.close(); no(tx.error); }; };
  });
  // Reflect's own way in for a spoken line: it waits in an inbox, and Reflect adds it to that day as a bullet.
  function add(words, at) {
    const INBOX = 'mindspace.demo.inbox.v1', inbox = JSON.parse(localStorage.getItem(INBOX) || '{}'), parts = [''];
    for (const w of words.replace(/\s+/g, ' ').trim().split(' ')) { if ((parts.at(-1) + ' ' + w).length > 1800) parts.push(''); parts[parts.length - 1] = (parts.at(-1) + ' ' + w).trim(); }
    parts.forEach(text => { const id = crypto.randomUUID(); inbox[id + '.json'] = JSON.stringify({ version: 1, id, kind: 'append', text, capturedAt: at, source: 'deep-link' }); });
    localStorage.setItem(INBOX, JSON.stringify(inbox)); dispatchEvent(new Event('focus'));
  }
  async function send(w) {
    say('Turning it into words…');
    let got; try { got = await (await fetch('/words', { method: 'POST', headers: { 'Content-Type': w.type }, body: w.audio })).json(); } catch { got = { problem: 'failed' }; }
    if (got.words) { add(got.words, w.at); await store('readwrite', s => s.delete(w.id)).catch(() => {}); say("It's on today's page. The recording is deleted.", 4000); return; }
    say((WHY['words' in got ? 'empty' : got.problem] || WHY.failed) + ' Your recording is still here.', 0,
      el('button', { type: 'button', textContent: 'Try again', onclick: () => send(w) }), el('button', { type: 'button', textContent: 'Delete it', onclick: async () => { await store('readwrite', s => s.delete(w.id)).catch(() => {}); note.hidden = true; } }));
  }
  // Something left from last time waits for a tap; nothing is sent by itself.
  async function again() { const left = await store('readonly', s => s.getAll()).catch(() => []); if (left.length) say(left.length === 1 ? 'One recording is still waiting to become words.' : left.length + ' recordings are still waiting to become words.', 0, el('button', { type: 'button', textContent: 'Do it now', onclick: async () => { for (const w of left) await send(w); } })); }

  // ---- recording ----
  const bars = Array.from({ length: 25 }, () => el('i')), clock = el('p', { id: 'ms-clock' }), wave = el('div', { id: 'ms-wave' }, ...bars); clock.setAttribute('role', 'timer'); wave.setAttribute('aria-hidden', 'true');
  const drop = el('button', { type: 'button', textContent: 'Delete' }), stop = el('button', { type: 'button', id: 'ms-stop', ariaLabel: 'Stop and keep' }), pause = el('button', { type: 'button', textContent: 'Pause' });
  const sheet = el('dialog', { className: 'ms-sheet', ariaLabel: 'Recording' }, clock, wave, el('div', { className: 'ms-row' }, drop, stop, pause), el('p', { className: 'ms-small', textContent: 'ElevenLabs turns it into words. The recording is deleted here once they are saved.' }));
  let rec = null, seconds = 0, tick = null, thrown = false, busy = false;
  const show = () => { clock.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'); };
  const run = on => { clearInterval(tick); tick = on ? setInterval(() => { seconds++; show(); }, 1000) : null; pause.textContent = on ? 'Pause' : 'Go on'; };
  async function record() {
    if (busy) return; busy = true; note.hidden = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), type = ['audio/webm;codecs=opus', 'audio/mp4'].find(x => MediaRecorder.isTypeSupported(x)), at = new Date().toISOString(), parts = [];
      rec = new MediaRecorder(stream, type ? { mimeType: type } : {}); rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      const sound = new AudioContext(), ear = sound.createAnalyser(), heard = new Uint8Array(ear.fftSize), levels = bars.map(() => .12); sound.createMediaStreamSource(stream).connect(ear);
      const moving = setInterval(() => { if (!rec || rec.state !== 'recording') return; ear.getByteTimeDomainData(heard); levels.shift(); levels.push(Math.min(1, .12 + Math.max(...heard.map(x => Math.abs(x - 128))) / 50)); bars.forEach((b, i) => { b.style.transform = `scaleY(${levels[i]})`; }); }, 80);
      rec.onstop = async () => {
        clearInterval(moving); sound.close(); stream.getTracks().forEach(x => x.stop()); const mime = rec.mimeType; rec = null; if (thrown) return;
        const w = { id: crypto.randomUUID(), at, type: mime, audio: new Blob(parts, { type: mime }) }; await store('readwrite', s => s.put(w)).catch(() => {}); send(w);
      };
      rec.start(1000); seconds = 0; thrown = false; drop.textContent = 'Delete'; show(); run(true); sheet.showModal(); stop.focus();
    } catch (e) { say(e.name === 'NotAllowedError' ? "Your browser isn't letting Mindspace use the microphone. You can allow it next to the web address." : "I couldn't find a microphone.", 7000); }
    busy = false;
  }
  pause.onclick = () => { const on = !tick; run(on); on ? rec.resume() : rec.pause(); };
  stop.onclick = () => sheet.close();
  drop.onclick = () => { if (drop.textContent === 'Delete') { drop.textContent = 'Tap again'; return; } thrown = true; sheet.close(); };
  sheet.addEventListener('close', () => { run(false); if (rec) rec.stop(); }); // however it closes, the recording is kept, unless it was deleted

  talk.onclick = () => records ? record() : newLine();
  document.body.append(talk, note, sheet);
})();
