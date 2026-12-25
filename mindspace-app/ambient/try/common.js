// Shared by the experiments: Maya's lines and Claude's stories (../stories.js), dates, which stories come up together, where the circles go, and a soft spring.
(() => {
  const { lines, stories } = window.MAYA;
  const day = d => new Date(d + 'T12:00');
  const date = d => day(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  const month = d => day(d).toLocaleDateString('en-GB', { month: 'long' });
  const apart = (a, b) => Math.round(Math.abs(day(b) - day(a)) / 864e5);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const most = Math.max(...stories.map(s => s.lines.length));

  // Two stories come up together when they share a line, or two of their lines fall on the same day or the next.
  const links = [];
  stories.forEach((a, i) => stories.forEach((b, j) => {
    if (j <= i) return; let s = 0;
    for (const x of a.lines) for (const y of b.lines) if (x === y || apart(lines[x - 1][0], lines[y - 1][0]) <= 1) s++;
    if (s) links.push({ i, j, s });
  }));
  const strongest = Math.max(...links.map(l => l.s), 1);

  // Circles sized by how many times, placed without overlapping; stories that come up together sit closer.
  function layout(W, H, scale = 1) {
    const unit = Math.min(W, H * .8) / 7.2 * scale;
    const R = stories.map(s => unit * (.75 + .55 * Math.sqrt(s.lines.length / most)));
    const order = stories.map((_, i) => i).sort((a, b) => stories[b].lines.length - stories[a].lines.length);
    const P = stories.map(() => [W / 2, H / 2]);
    order.forEach((i, k) => { const a = k * 2.39996, d = k ? 40 + 52 * Math.sqrt(k) : 0; P[i] = [W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d]; });
    for (let step = 0; step < 400; step++) {
      for (const { i, j, s } of links) {
        const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || 1, want = R[i] + R[j] + 14, f = (d - want) * .004 * Math.min(s, 4);
        if (d > want) { P[i][0] += dx / d * f; P[i][1] += dy / d * f; P[j][0] -= dx / d * f; P[j][1] -= dy / d * f; }
      }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || .1, want = R[i] + R[j] + 16;
        if (d < want) { const f = (want - d) / 2; P[i][0] -= dx / d * f; P[i][1] -= dy / d * f; P[j][0] += dx / d * f; P[j][1] += dy / d * f; }
      }
      P.forEach((p, i) => { if (step < 360) { p[0] += (W / 2 - p[0]) * .01; p[1] += (H / 2 - p[1]) * .01; } p[0] = Math.max(R[i] + 6, Math.min(W - R[i] - 6, p[0])); p[1] = Math.max(R[i] + 6, Math.min(H - R[i] - 6, p[1])); });
    }
    return { R, P };
  }

  // A spring with no bounce: it eases towards where it's told to go and never overshoots.
  function spring(value = 0, stiffness = 40) {
    const s = { value, to: value, v: 0 };
    s.step = dt => { const k = stiffness, c = 2 * Math.sqrt(k); s.v += (-k * (s.value - s.to) - c * s.v) * dt; s.value += s.v * dt; if (Math.abs(s.value - s.to) < 1e-4 && Math.abs(s.v) < 1e-4) { s.value = s.to; s.v = 0; } return s.value; };
    s.moving = () => s.value !== s.to || s.v !== 0;
    return s;
  }
  // One loop for everything that moves; it sleeps when nothing does.
  const jobs = new Set(); let last = 0, on = false;
  function loop(t) { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; for (const j of [...jobs]) if (j(dt) === false) jobs.delete(j); on = jobs.size > 0; if (on) requestAnimationFrame(loop); }
  const every = job => { jobs.add(job); if (!on) { on = true; last = performance.now(); requestAnimationFrame(loop); } };

  // A story's lines, oldest first, with the time between them.
  function readList(i) {
    const ol = document.createElement('ol'); ol.className = 'lines';
    const ls = stories[i].lines.map(n => lines[n - 1]);
    ls.forEach(([d, w], k) => {
      if (k) { const g = Math.round(apart(ls[k - 1][0], d) / 7); if (g >= 1) { const li = document.createElement('li'); li.className = 'gap'; li.textContent = `${g} ${g === 1 ? 'week' : 'weeks'} later`; ol.append(li); } }
      const li = document.createElement('li'), small = document.createElement('small'); small.textContent = date(d); li.append(small, w); ol.append(li);
    });
    return ol;
  }
  const span = i => { const ls = stories[i].lines.map(n => lines[n - 1]); return `${ls.length} times, ${date(ls[0][0])} to ${date(ls.at(-1)[0])}`; };
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };

  // Puts the circles and the lines between them into box. Each circle's size, glow and words can then be set from 0 to 1.
  function drawMap(box, R, P, onTouch) {
    box.querySelectorAll('.c, svg.links').forEach(x => x.remove());
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'links'); svg.setAttribute('aria-hidden', 'true'); box.append(svg);
    const ls = links.map(({ i, j, s }) => {
      const l = document.createElementNS(svg.namespaceURI, 'line'), dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || 1;
      l.setAttribute('x1', P[i][0] + dx / d * R[i]); l.setAttribute('y1', P[i][1] + dy / d * R[i]); l.setAttribute('x2', P[j][0] - dx / d * R[j]); l.setAttribute('y2', P[j][1] - dy / d * R[j]);
      l.setAttribute('stroke-width', 1 + 2.5 * s / strongest); l.style.opacity = 0; svg.append(l);
      return { el: l, i, j, full: .15 + .45 * s / strongest };
    });
    const cs = stories.map((s, i) => {
      const b = el('button', 'c' + (s.wish ? ' wish' : '')); b.type = 'button';
      b.style.transform = `translate3d(${P[i][0]}px, ${P[i][1]}px, 0)`;
      const r = R[i], disc = el('span', 'disc'), glow = el('span', 'glow'), label = el('span', 'label');
      Object.assign(disc.style, { width: 2 * r + 'px', height: 2 * r + 'px', left: -r + 'px', top: -r + 'px' });
      Object.assign(glow.style, { width: 3 * r + 'px', height: 3 * r + 'px', left: -1.5 * r + 'px', top: -1.5 * r + 'px' });
      Object.assign(label.style, { width: 1.64 * r + 'px', height: 2 * r + 'px', left: -.82 * r + 'px', top: -r + 'px' });
      const inner = el('span'); inner.append(el('span', '', s.words), el('small', '', s.lines.length + ' times')); label.append(inner);
      b.append(glow, disc, label); if (onTouch) b.onclick = () => onTouch(i); box.append(b);
      return { el: b, disc, glow, label, grow: k => { disc.style.transform = `scale(${k})`; label.style.opacity = Math.max(0, Math.min(1, (k - .55) / .3)); }, shine: o => { glow.style.opacity = o; } };
    });
    return { cs, ls };
  }

  window.MS = { lines, stories, links, strongest, most, layout, spring, every, readList, span, date, month, apart, still, el, drawMap };
})();
