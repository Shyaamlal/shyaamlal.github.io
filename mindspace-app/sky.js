// Sky: every line in the journal is a star. She joins the ones that belong together and can keep them as a constellation.
// It only reads the day pages (Reflect Open keeps one Markdown file per day) and never changes them. No AI, nothing sent anywhere.
(() => {
  const NOTES = 'mindspace.day.v1', KEPT = 'mindspace.day.sky.v1', NS = 'http://www.w3.org/2000/svg';
  const el = (tag, props = {}, ...kids) => { const x = Object.assign(document.createElement(tag), props); x.append(...kids); return x; };
  const get = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
  const by = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const seed = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; }; // a line keeps its place in the sky
  const day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const same = (a, b) => a.day === b.day && a.words === b.words;
  function lines() {
    return get(NOTES, []).map(([path, f]) => [path.match(/^daily\/(\d{4}-\d\d-\d\d)\.md$/)?.[1], f.contents]).filter(x => x[0]).sort((a, b) => a[0] < b[0] ? -1 : 1)
      .flatMap(([d, text]) => text.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')
        .map(x => x.replace(/^\s*(?:[-*+]|\d+[.)]|#{1,6}|>)\s+/, '').replace(/^\[[ xX]\]\s+/, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/(\*\*|==|~~)(.+?)\1/g, '$2').replace(/\\([\\`*_{}[\]()#+\-.!=~>|])/g, '$1').trim())
        .filter(x => x && !/^[-*+]$/.test(x)).map(words => ({ day: d, words })));
  }

  const open = el('button', { id: 'ms-sky-open', type: 'button', ariaLabel: 'Sky' });
  open.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6l5 .5 4 3 1 6.5 7 1 1.5-6.5-9.5-1"/><g fill="currentColor" stroke="none"><circle cx="2.5" cy="6" r="1.7"/><circle cx="7.5" cy="6.5" r="1.7"/><circle cx="11.5" cy="9.5" r="1.7"/><circle cx="12.5" cy="16" r="1.7"/><circle cx="19.5" cy="17" r="1.7"/><circle cx="21" cy="10.5" r="1.7"/></g></svg>';
  const sky = el('dialog', { id: 'ms-sky', ariaLabel: 'Sky' });
  const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
  const top = (text, ...more) => { const h = el('h2', { tabIndex: -1 }, text); return el('div', { className: 'top' }, h, ...more); };
  const list = ls => { const ol = el('ol'); ol.append(...ls.map(l => el('li', {}, el('small', {}, day(l.day)), l.words))); return ol; };

  function draw(chosen = [], where = null) {
    const all = lines(), kept = get(KEPT, []), W = Math.min(560, innerWidth), ROW = 96; let on = chosen.map(l => all.findIndex(x => same(x, l))).filter(i => i >= 0);
    const at = all.map((l, i) => { const s = seed(l.day + l.words); return [W * (.15 + (i % 4) * .235) + (by(s) - .5) * W * .13, 60 + Math.floor(i / 4) * ROW + by(s + 9) * 52]; });
    const hint = 'Every star is a line you wrote. Touch the ones that belong together.';
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'joins'); svg.setAttribute('aria-hidden', 'true');
    const say = el('div', { className: 'say' }), space = el('div', { className: 'space' }, svg), field = el('div', { className: 'field' }, space); say.setAttribute('role', 'status');
    space.style.height = Math.ceil(all.length / 4) * ROW + 70 + 'px';
    const join = (a, b, cls) => { const p = document.createElementNS(NS, 'line'); p.setAttribute('class', cls); [['x1', at[a][0]], ['y1', at[a][1]], ['x2', at[b][0]], ['y2', at[b][1]]].forEach(([k, v]) => p.setAttribute(k, v)); svg.append(p); };
    const stars = all.map((l, i) => { const s = el('button', { type: 'button', className: 'star', ariaLabel: day(l.day) + '. ' + l.words, onclick: () => touch(i) }), n = seed(l.day + l.words); s.style.cssText = `left:${at[i][0]}px;top:${at[i][1]}px;--s:${7 + by(n + 3) * 8}px;--d:${-by(n) * 4}s`; return s; });
    let month = ''; all.forEach((l, i) => { if (i % 4 === 0 && l.day.slice(0, 7) !== month) { month = l.day.slice(0, 7); const m = el('span', { className: 'month' }, new Date(l.day + 'T12:00').toLocaleDateString('en-GB', { month: 'long' })); m.style.top = Math.floor(i / 4) * ROW + 4 + 'px'; space.append(m); } });
    space.append(...stars);
    kept.forEach(k => {
      const is = k.lines.map(l => all.findIndex(x => same(x, l))).filter(i => i >= 0); is.slice(1).forEach((n, j) => join(is[j], n, 'kept'));
      const [x, y] = is.length ? at[is[0]] : [22, 60], b = button(k.name || 'No name yet', () => read(k.lines, k), 'name'); b.style.left = Math.min(x, W * .5) + 'px'; b.style.top = y + 14 + 'px'; space.append(b);
    });
    function show(last) {
      svg.querySelectorAll('.now').forEach(x => x.remove()); on.slice(1).forEach((n, k) => join(on[k], n, 'now')); stars.forEach((s, i) => s.setAttribute('aria-pressed', String(on.includes(i))));
      const l = all[last ?? on.at(-1)]; say.replaceChildren(); if (!l || !on.length) return;
      say.append(el('small', {}, day(l.day)), l.words, ...(on.length > 1 ? [el('div', { className: 'acts' }, button(`Read these ${on.length}`, () => read([...on].sort((a, b) => a - b).map(i => all[i])), 'big'), button('Clear', () => { on = []; show(); }))] : []));
    }
    function touch(i) { on = on.includes(i) ? on.filter(x => x !== i) : on.concat(i); show(on.includes(i) ? i : undefined); stars[i].scrollIntoView({ block: 'nearest' }); }
    sky.replaceChildren(top(all.length ? hint : 'Nothing here yet. Every line you write becomes a star.', button('Close', () => sky.close())), field, say); show();
    field.scrollTop = where ?? field.scrollHeight; // the newest are at the bottom
    sky.querySelector('h2').focus({ preventScroll: true });
  }

  function read(ls, k) {
    const where = sky.querySelector('.field')?.scrollTop, name = el('input', { value: k?.name || '', maxLength: 40, ariaLabel: 'Give it a name, if it has one', placeholder: 'Give it a name, if it has one', enterKeyHint: 'done', autocomplete: 'off' });
    const save = () => { const all = get(KEPT, []), i = all.findIndex(x => x.id === k?.id), it = { id: k?.id || crypto.randomUUID(), name: name.value.trim(), lines: ls }; if (i >= 0) all[i] = it; else all.push(it); localStorage.setItem(KEPT, JSON.stringify(all)); draw([], where); };
    name.onkeydown = e => { if (e.key === 'Enter') save(); };
    const apart = button('Take it apart', () => { if (apart.textContent !== 'Tap again') { apart.textContent = 'Tap again'; return; } localStorage.setItem(KEPT, JSON.stringify(get(KEPT, []).filter(x => x.id !== k.id))); draw([], where); });
    sky.replaceChildren(top('Your constellation', button('Back', () => draw(k ? [] : ls, where))), el('div', { className: 'read' }, list(ls), name, el('div', { className: 'acts' }, button('Keep it', save, 'big'), ...(k ? [apart] : []))));
    sky.querySelector('h2').focus({ preventScroll: true });
  }

  // Reflect saves 0.8 seconds after she stops typing, so wait for that before reading.
  let typed = 0; document.addEventListener('input', () => { typed = Date.now(); }, true);
  open.onclick = () => { document.activeElement?.blur(); const wait = typed + 1100 - Date.now(); if (wait <= 0) { sky.showModal(); return draw(); } sky.replaceChildren(top('Looking up…')); sky.showModal(); setTimeout(draw, wait); };
  addEventListener('resize', () => { if (sky.open && sky.querySelector('.field') && !sky.querySelector('.star[aria-pressed="true"]')) draw([], sky.querySelector('.field').scrollTop); });
  document.body.append(open, sky);
})();
