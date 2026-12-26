// Mindspace for real use: sign in once with a code from an email (decision 0003), then the day page,
// with each day's words saved to the person's own account in Mindspace's EU database (decision 0002).
// A copy stays on the phone, so it opens and works without signal; it catches up when there is signal again.
//
// The day page (Reflect Open, ../day/) keeps its days in localStorage under KEY as [[path, { contents, modifiedMs }], ...].
// This file fills that in from the account before the day page starts, then watches it and saves what changed.
// Nothing here prints or sends anyone's words anywhere but their own account.
(() => {
  // Where things are kept on the phone. The preview (preview.js) keeps its own, so it never touches anyone's day page.
  const P = window.MS_PREFIX || 'mindspace', KEY = `${P}.day.v1`, SYNCED = `${P}.synced`, OWNER = `${P}.owner`, AUTH = `${P}.auth`;
  const da = (navigator.language || '').toLowerCase().startsWith('da');
  // Danish for Lene, English for Lilo (17 Dec), by the phone's language. The Danish is Claude's: to be checked by a Danish speaker.
  const T = da ? {
    title: 'Mindspace', email: 'Skriv din e-mail, så sender jeg dig en kode.', emailLabel: 'Din e-mail', send: 'Send kode',
    sent: e => `Jeg har sendt en kode til ${e}. Det kan tage et minut. Kig i spam, hvis den ikke kommer.`, codeLabel: 'Koden fra e-mailen', signIn: 'Log ind', other: 'Brug en anden e-mail',
    unknown: 'Den e-mail kender Mindspace ikke endnu. Skriv til Shyaam, så tilføjer han dig.', wrong: 'Koden passer ikke. Prøv igen, eller send en ny kode.', offline: 'Der er ingen forbindelse lige nu. Prøv igen om lidt.',
    me: 'Mig', signedIn: e => `Logget ind som ${e}`, saved: 'Alt er gemt på din konto.', waiting: 'Noget er kun gemt på telefonen indtil videre. Det bliver gemt på din konto, når der er forbindelse.',
    where: 'Dine ord gemmes i Mindspaces egen database i EU (Frankfurt). Kun du kan se dem i appen. Shyaam kan teknisk set læse databasen.',
    download: 'Hent alt, hvad du har skrevet', out: 'Log ud', outSure: 'Log ud? Det, der er gemt på din konto, bliver der. Telefonen glemmer det.', close: 'Luk', file: 'mindspace',
  } : {
    title: 'Mindspace', email: "Type your email and I'll send you a code.", emailLabel: 'Your email', send: 'Send code',
    sent: e => `I've sent a code to ${e}. It can take a minute. If it doesn't come, look in spam.`, codeLabel: 'The code from the email', signIn: 'Sign in', other: 'Use another email',
    unknown: "Mindspace doesn't know that email yet. Write to Shyaam and he'll add you.", wrong: "That code doesn't match. Try again, or send a new code.", offline: 'No connection right now. Try again in a moment.',
    me: 'Me', signedIn: e => `Signed in as ${e}`, saved: 'Everything is saved to your account.', waiting: "Some of it is only on this phone for now. It's saved to your account when there's a connection.",
    where: "Your words are kept in Mindspace's own database in the EU (Frankfurt). Only you can see them in the app. Shyaam could technically read the database.",
    download: "Download everything you've written", out: 'Sign out', outSure: "Sign out? What's saved to your account stays there. This phone forgets it.", close: 'Close', file: 'mindspace',
  };

  // The account, through Supabase. The checks put a stand-in in window.MS_BACKEND instead.
  function supabaseBackend({ url, key }) {
    const sb = window.supabase.createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: AUTH } });
    const fail = e => { const m = String((e && e.message) || e); const x = new Error(m); x.kind = /fetch|network|Failed to fetch|Load failed/i.test(m) ? 'offline' : /signups? not allowed|not found|user/i.test(m) ? 'unknown' : /expired|invalid|token/i.test(m) ? 'wrong' : 'other'; return x; };
    let user = null;
    return {
      async session() { const { data } = await sb.auth.getSession(); user = data.session && data.session.user; if (user) return { id: user.id, email: user.email }; const kept = localStorage.getItem(AUTH); if (kept) { try { const u = JSON.parse(kept).user; if (u) { user = u; return { id: u.id, email: u.email, kept: true }; } } catch {} } return null; },
      async sendCode(email) { const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }); if (error) throw fail(error); },
      async verify(email, token) { const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' }); if (error) throw fail(error); user = data.user; return { id: user.id, email: user.email }; },
      async pull() { const { data, error } = await sb.from('days').select('path, contents, modified_ms'); if (error) throw fail(error); return data; },
      async push(rows) { const { error } = await sb.from('days').upsert(rows.map(r => ({ user_id: user.id, ...r })), { onConflict: 'user_id,path' }); if (error) throw fail(error); },
      async signOut() { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); },
    };
  }
  const B = window.MS_BACKEND || supabaseBackend(window.MS_CONFIG);

  const el = (tag, attrs = {}, ...kids) => { const x = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) k === 'text' ? x.textContent = v : k.startsWith('on') ? x[k] = v : x.setAttribute(k, v); x.append(...kids); return x; };
  const read = () => { try { return new Map(JSON.parse(localStorage.getItem(KEY)) || []); } catch { return new Map(); } };
  const write = m => localStorage.setItem(KEY, JSON.stringify([...m]));
  const synced = () => { try { return JSON.parse(localStorage.getItem(SYNCED)) || {}; } catch { return {}; } };
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error('timeout'), { kind: 'offline' })), ms))]);

  // Before the day page starts: take in what the account has. The newer copy of each day wins.
  async function takeIn(me) {
    if (localStorage.getItem(OWNER) && localStorage.getItem(OWNER) !== me.id) { localStorage.removeItem(KEY); localStorage.removeItem(SYNCED); } // someone else used this phone
    localStorage.setItem(OWNER, me.id);
    try {
      const rows = await withTimeout(B.pull(), 8000), local = read(), s = synced();
      for (const r of rows) { const here = local.get(r.path); if (!here || here.modifiedMs < r.modified_ms) local.set(r.path, { contents: r.contents, modifiedMs: r.modified_ms }); s[r.path] = Math.max(s[r.path] || 0, r.modified_ms); }
      write(local); localStorage.setItem(SYNCED, JSON.stringify(s));
    } catch {} // no signal: open with what's on the phone
    // An empty journal starts empty: with nothing kept, the day page would fill itself with its sample lines (and they'd be saved to her account).
    if (localStorage.getItem(KEY) === null) localStorage.setItem(KEY, '[]');
  }

  // After: every few seconds, and when the app is put away, save the days that changed since they were last saved.
  let busy = false, lastOk = Date.now(), pending = false;
  async function save() {
    if (busy) return; busy = true;
    try {
      const s = synced(), rows = [...read()].filter(([p, f]) => (s[p] || 0) < f.modifiedMs).map(([path, f]) => ({ path, contents: f.contents, modified_ms: f.modifiedMs }));
      pending = rows.length > 0;
      if (rows.length) { await withTimeout(B.push(rows), 10000); const n = synced(); for (const r of rows) n[r.path] = Math.max(n[r.path] || 0, r.modified_ms); localStorage.setItem(SYNCED, JSON.stringify(n)); pending = false; }
      lastOk = Date.now();
    } catch {} finally { busy = false; status(); }
  }

  // The sign-in screen.
  function signIn() {
    return new Promise(done => {
      const box = el('main', { class: 'ms-gate', lang: da ? 'da' : 'en' }), note = el('p', { class: 'ms-note', role: 'alert' });
      let email = '';
      const problem = e => note.textContent = T[e.kind] || T.offline;
      function askEmail() {
        const input = el('input', { type: 'email', id: 'ms-email', autocomplete: 'email', inputmode: 'email', required: '', autocapitalize: 'off', spellcheck: 'false' }); input.value = email;
        const form = el('form', { onsubmit: async e => { e.preventDefault(); email = input.value.trim(); if (!email) return; btn.disabled = true; note.textContent = ''; try { await B.sendCode(email); askCode(); } catch (x) { problem(x); btn.disabled = false; } } });
        const btn = el('button', { type: 'submit', text: T.send });
        form.append(el('label', { for: 'ms-email', text: T.emailLabel }), input, btn);
        box.replaceChildren(el('h1', { text: T.title }), el('p', { text: T.email }), form, note); input.focus();
      }
      function askCode() {
        const input = el('input', { type: 'text', id: 'ms-code', autocomplete: 'one-time-code', inputmode: 'numeric', required: '', maxlength: '10' });
        const form = el('form', { onsubmit: async e => { e.preventDefault(); btn.disabled = true; note.textContent = ''; try { const me = await B.verify(email, input.value.replace(/\s/g, '')); box.remove(); done(me); } catch (x) { problem(x.kind === 'unknown' ? Object.assign(x, { kind: 'wrong' }) : x); btn.disabled = false; } } });
        const btn = el('button', { type: 'submit', text: T.signIn });
        form.append(el('label', { for: 'ms-code', text: T.codeLabel }), input, btn);
        box.replaceChildren(el('h1', { text: T.title }), el('p', { text: T.sent(email) }), form, note, el('button', { type: 'button', class: 'ms-plain', text: T.other, onclick: () => { note.textContent = ''; askEmail(); } })); input.focus();
      }
      document.body.append(box); askEmail();
    });
  }

  // The "Me" sheet: who's signed in, whether everything is saved, where the words are, download, sign out.
  let sheet, line, me;
  function status() { if (line) line.textContent = pending ? T.waiting : T.saved; }
  function makeMe() {
    const open = el('button', { type: 'button', id: 'ms-me', 'aria-haspopup': 'dialog', text: T.me });
    line = el('p'); sheet = el('dialog', { class: 'ms-sheet-me', lang: da ? 'da' : 'en', 'aria-label': T.me });
    const dl = el('button', { type: 'button', text: T.download, onclick: download });
    const out = el('button', { type: 'button', class: 'ms-plain', text: T.out, onclick: async () => { if (!confirm(T.outSure)) return; await save(); await B.signOut(); [KEY, SYNCED, OWNER, AUTH].forEach(k => localStorage.removeItem(k)); location.reload(); } });
    sheet.append(el('p', { class: 'ms-who', text: T.signedIn(me.email) }), line, el('p', { class: 'ms-where', text: T.where }), dl, out, el('button', { type: 'button', class: 'ms-plain ms-close', text: T.close, onclick: () => sheet.close() }));
    open.onclick = () => { save(); status(); sheet.showModal(); };
    sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
    document.body.append(open, sheet); status();
  }
  // Everything she wrote, in one plain text file, oldest day first.
  async function download() {
    const days = [...read()].filter(([p]) => /\d{4}-\d{2}-\d{2}/.test(p)).sort(([a], [b]) => a < b ? -1 : 1);
    const text = days.map(([p, f]) => `# ${p.match(/\d{4}-\d{2}-\d{2}/)[0]}\n\n${f.contents.trim()}\n`).join('\n');
    const name = `${T.file}-${new Date().toISOString().slice(0, 10)}.md`, file = new File([text], name, { type: 'text/markdown' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = el('a', { href: URL.createObjectURL(file), download: name }); document.body.append(a); a.click(); a.remove();
  }

  async function start() {
    me = await B.session().catch(() => null);
    if (!me) me = await signIn();
    await takeIn(me);
    await import(window.MS_ENTRY); // the day page itself
    makeMe();
    setInterval(save, 4000);
    addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    addEventListener('pagehide', save);
    window.MS_SAVE = save; // for the checks
  }
  start();
})();
