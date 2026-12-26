// Puts Maya's made-up journal into this demo's own storage (never the real day page's), dated so her last line is yesterday.
// It's put in again each new day, so anything typed here is gone the next day: it's a demo.
(() => {
  const J = window.JOURNAL, KEY = 'mindspace.next.v1', SEEDED = 'mindspace.next.seeded', stamp = J.yesterday + ' ' + J.version;
  try { if (localStorage.getItem(SEEDED) === stamp) return; } catch { return; }
  const byDay = {}; J.lines.forEach(([d, w]) => (byDay[d] ||= []).push(w));
  const files = Object.keys(byDay).sort().map((d, k, all) => [`daily/${d}.md`, { contents: byDay[d].map(w => `- ${w}\n`).join(''), modifiedMs: Date.now() - (all.length - k) * 60000 }]);
  try { localStorage.setItem(KEY, JSON.stringify(files)); localStorage.setItem(SEEDED, stamp); localStorage.removeItem('mindspace.next.ticked'); } catch {}
})();
