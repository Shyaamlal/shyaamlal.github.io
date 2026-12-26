// The preview of Mindspace for real use, to see what Lene gets before there's a database (on shyaamlal.github.io, made by make.sh preview).
// The same screens; only the account is a stand-in kept in this browser: no email is sent, the code is shown, nothing leaves the phone.
// It keeps everything under mindspace.preview.*, so the day page's own notes are never touched.
(() => {
  window.MS_PREFIX = 'mindspace.preview';
  const DB = 'mindspace.preview.account', CODE = '123456';
  const db = () => { try { return JSON.parse(localStorage.getItem(DB)) || { days: {} }; } catch { return { days: {} }; } };
  const me = () => JSON.parse(localStorage.getItem('mindspace.preview.auth'));
  window.MS_BACKEND = {
    session: async () => me(),
    sendCode: async () => {},
    verify: async (email, code) => { if (code !== CODE) throw Object.assign(new Error('wrong'), { kind: 'wrong' }); const u = { id: 'preview-' + email.toLowerCase(), email }; localStorage.setItem('mindspace.preview.auth', JSON.stringify(u)); return u; },
    pull: async () => Object.values(db().days[me().id] || {}),
    push: async rows => { const d = db(); for (const r of rows) (d.days[me().id] ||= {})[r.path] = r; localStorage.setItem(DB, JSON.stringify(d)); },
    signOut: async () => localStorage.removeItem('mindspace.preview.auth'),
  };
  // A strip on the sign-in screen saying what's different here.
  const strip = document.createElement('p'); strip.className = 'ms-preview';
  strip.textContent = `Preview: no email is sent here. The code is ${CODE}. What you write stays in this browser.`;
  const show = () => { strip.hidden = !document.querySelector('.ms-gate'); if (strip.hidden) return; if (!strip.isConnected) document.body.append(strip); };
  new MutationObserver(show).observe(document.documentElement, { childList: true, subtree: true });
})();
