// The demo's day page side of Review.
// 1. The round button at the bottom left (where Sky was) is now "Review": it opens the map of what keeps coming back.
// 2. On a finished day (not today), under the day's lines, a quiet "See earlier lines" for each story a line belongs to.
//    It sits under the day, never inside her writing, and hides while she writes. No count beside it (Codex: it "could feel like being watched").
(() => {
  const J = window.JOURNAL, star = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6l5 .5 4 3 1 6.5 7 1 1.5-6.5-9.5-1"/><g fill="currentColor" stroke="none"><circle cx="2.5" cy="6" r="1.7"/><circle cx="7.5" cy="6.5" r="1.7"/><circle cx="11.5" cy="9.5" r="1.7"/><circle cx="12.5" cy="16" r="1.7"/><circle cx="19.5" cy="17" r="1.7"/><circle cx="21" cy="10.5" r="1.7"/></g></svg>';
  const host = document.createElement('div'); host.hidden = true; document.body.append(host);
  const review = MSReview.mount(host, { inDay: true });
  const open = document.createElement('button'); open.id = 'ms-review-open'; open.type = 'button'; open.innerHTML = star + '<span>Review</span>'; open.onclick = () => review.open();
  document.body.append(open);

  // Which line of Maya's is this paragraph? Matched by its words; only lines from before today count.
  const byText = new Map(); J.lines.forEach(([d, w], k) => { if (d < J.today) byText.set(w.trim(), k + 1); });
  const box = document.createElement('div'); box.id = 'ms-earlier'; box.hidden = true; document.body.append(box);
  let shownKey = '';
  function look() {
    const pm = [...document.querySelectorAll('.ProseMirror')].find(x => { const r = x.getBoundingClientRect(); return Math.abs(r.left) < 4 && r.width > 0; });
    const writing = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ProseMirror');
    if (!pm || writing || !host.hidden) { box.hidden = true; return; }
    const ps = [...pm.querySelectorAll('p')], found = [];
    let day = null;
    for (const p of ps) { const n = byText.get(p.textContent.trim()); if (!n) continue; day = J.lines[n - 1][0]; for (const i of review.storyOf(n)) if (!found.some(f => f.i === i)) found.push({ i, day }); }
    const key = found.map(f => f.i).join(',');
    if (!found.length) { box.hidden = true; shownKey = ''; return; }
    if (key !== shownKey) {
      shownKey = key; box.replaceChildren();
      found.slice(0, 3).forEach(({ i, day }) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = star; b.append(`${J.stories[i].words}: see earlier lines`); b.onclick = () => review.openStory(i, day); box.append(b); });
    }
    const last = ps.at(-1).getBoundingClientRect();
    box.style.top = (last.bottom + 14) + 'px'; box.hidden = false;
  }
  // Follow the page every frame (it's a few lookups), so the links move with the day when it scrolls or is swiped.
  const frame = () => { if (!document.hidden) look(); requestAnimationFrame(frame); }; requestAnimationFrame(frame);
})();
