// Review: what keeps coming back in someone's journal. One piece, used on its own page (index.html here)
// and inside the demo day page. It reads window.JOURNAL (journal.js) and keeps itself apart in a shadow root,
// so its look and the day page's look don't touch.
//
// Shape (decision 0008): it opens on "since last time" with a handful of stories; each one settles once read;
// when all are read it ends. A second door, "Just the to-dos", lists the to-dos Claude found in the notes.
// After Codex's reviews (25 Dec): words and one count in each circle, her words never shrink (a busy map scrolls),
// faint joining lines, no story looks special, and going in has three steps so only one set of words shows at a time.
//
// The "next" copy (26 Dec, his yes to the five proposals; the Sunday demo keeps ../zoom/review.js):
// - The grouping stays put: stories come saved (steady.mjs), and a bigger change Claude suggests is asked once ("Join them?").
// - Her say: every #tag of hers is a story; she can name any of Claude's stories once; "This line doesn't belong" takes a line out.
//   All of it is kept on this phone and always wins over Claude.
// - A story opens on two moments, its first line and its latest, then "See all 16 lines".
// - Inside the day page, touching a date in a story opens that day. To-dos can go to Reminders (the phone's share sheet).
// - Circle sizes compare between times: one scale for every view, set by the biggest story of all.
(() => {
  const CSS = `
  :host { all: initial; position: fixed; inset: 0; z-index: 60; display: block; background: #0a0d2c; color: #f1efff; font: 500 1.0625rem/1.45 system-ui, -apple-system, sans-serif; -webkit-text-size-adjust: 100%; opacity: 0; transition: opacity .35s ease; -webkit-tap-highlight-color: transparent; }
  :host(.on) { opacity: 1; }
  * { box-sizing: border-box; }
  button { font: inherit; color: inherit; touch-action: manipulation; cursor: pointer; }
  .app { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .top { flex: none; padding: calc(.9rem + env(safe-area-inset-top)) 1.4rem 0; }
  .row { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
  h1 { margin: 0; font-size: 1.25rem; font-weight: 650; }
  .when { margin: .1rem 0 0; color: #c3c7f2; }
  .about { margin: .2rem 0 0; color: #f1efff; }
  .about { min-height: 1.45em; } /* room kept for it, so the map is measured with it there */
  .plain { min-height: 44px; margin: -.6rem -.4rem 0 0; padding: 0 .4rem; border: 0; background: none; color: #ffe9a8; font-weight: 600; }
  .scroller { position: relative; flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: none; }
  .scroller::-webkit-scrollbar { display: none; }
  .world { position: relative; margin: .3rem 0; transform-origin: 0 0; will-change: transform; }
  svg.links { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
  svg.links line { stroke: #aab3ff; stroke-linecap: round; }
  .c { position: absolute; left: 0; top: 0; width: 0; height: 0; border: 0; padding: 0; background: none; }
  .disc { position: absolute; border-radius: 50%; background: radial-gradient(circle at 50% 38%, #323a86, #262c6a 70%); box-shadow: 0 0 30px #8f9bff40; will-change: transform; transition: filter .8s, opacity .8s; }
  .c.seen .disc { opacity: .5; }
  .label { position: absolute; display: grid; place-items: center; text-align: center; pointer-events: none; transition: opacity .35s ease; }
  .c.seen .label { opacity: .7; }
  .label > span, .measure { font-size: 1.0625rem; line-height: 1.2; }
  .label small, .measure small { display: block; margin-top: .25rem; color: #c3c7f2; font-size: .9375rem; }
  .c.fade .label { opacity: 0 !important; }
  .going .c .label { transition: none; }
  .measure { position: absolute; left: -9999px; top: 0; visibility: hidden; display: block; text-align: center; }
  footer { flex: none; }
  .hint { margin: .4rem 1rem .1rem; text-align: center; color: #c3c7f2; font-size: .9375rem; }
  .hint.end { color: #f1efff; font-size: 1.0625rem; }
  .doors { display: flex; justify-content: center; gap: 1.2rem; margin: 0 1rem .3rem; }
  .doors button { min-height: 44px; padding: 0 .4rem; border: 0; background: none; color: #ffe9a8; font-size: .9375rem; font-weight: 600; }
  .times { display: flex; gap: 6px; width: 100%; max-width: 30rem; margin: 0 auto; padding: 0 1rem calc(.8rem + env(safe-area-inset-bottom)); }
  .times button { flex: 1; min-height: 44px; padding: 0 .3rem; border: 0; border-radius: 22px; background: #141947; color: #c3c7f2; font-size: .9375rem; font-weight: 600; white-space: nowrap; transition: background .4s, color .4s; }
  .times button[aria-pressed="true"] { background: #ffe9a8; color: #14102e; }
  .sheet { position: absolute; inset: 0; z-index: 3; overflow-y: auto; padding: 0 1.4rem calc(2rem + env(safe-area-inset-bottom)); opacity: 0; pointer-events: none; overscroll-behavior: contain; }
  .sheet.on { pointer-events: auto; }
  .bar { position: sticky; top: 0; z-index: 1; margin: 0 -1.4rem; padding: env(safe-area-inset-top) 1rem 0; transition: background .4s; }
  .sheet.scrolled .bar { background: linear-gradient(#0a0d2c 80%, #0a0d2c00); transition: none; }
  .bar .plain { margin: 0; }
  .head { min-height: 21dvh; display: flex; flex-direction: column; justify-content: flex-end; padding-bottom: 1rem; text-align: center; }
  h2 { margin: 0; font-size: 1.6rem; line-height: 1.2; font-weight: 650; }
  .span { margin: .4rem auto 0; max-width: 26rem; }
  .body { max-width: 34rem; margin: 0 auto; }
  h3 { margin: 1.8rem 0 1rem; color: #c3c7f2; font-size: .9375rem; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; }
  ol.lines { margin: 0; padding: 0 0 0 1.1rem; list-style: none; border-left: 2px solid #2e3477; }
  ol.lines li { position: relative; margin: 0 0 1.25rem; padding-left: .3rem; font-size: 1.1875rem; line-height: 1.4; }
  ol.lines li::before { content: ""; position: absolute; left: -1.62rem; top: .45rem; width: .7rem; height: .7rem; border-radius: 50%; background: #aab3ff; box-shadow: 0 0 12px 2px #8f9bff; }
  ol.lines li small { display: block; color: #c3c7f2; font-size: .9375rem; }
  ol.lines li.gap { margin-top: -.55rem; color: #c3c7f2; font-size: .9375rem; font-style: italic; } ol.lines li.gap::before { display: none; }
  .choose { display: flex; gap: 1.2rem; margin-top: .2rem; } .choose .plain { margin: 0; padding: 0 .2rem; font-size: 1rem; }
  ol.sounds li::before { background: none; box-shadow: inset 0 0 0 2px #aab3ff; }
  .name { margin: .6rem auto 0; } .name .plain { margin: 0; font-size: 1rem; }
  .name form { display: flex; gap: .5rem; justify-content: center; } .name input { min-width: 0; width: 14rem; min-height: 44px; padding: 0 .8rem; border: 1px solid #3a4190; border-radius: 12px; background: #141947; color: #f1efff; font: inherit; font-size: 1.0625rem; }
  ol.lines li small button.date { min-height: 32px; margin: -6px 0; padding: 0; border: 0; background: none; color: #ffe9a8; font-size: inherit; text-decoration: underline; text-decoration-color: #ffe9a866; text-underline-offset: 3px; }
  ol.lines li button.line { display: block; width: 100%; padding: 0; border: 0; background: none; text-align: left; font-size: inherit; line-height: inherit; cursor: pointer; }
  ol.lines li .out { min-height: 40px; margin: .2rem 0 0; padding: 0 .2rem; border: 0; background: none; color: #ffe9a8; font-size: .9375rem; font-weight: 600; }
  .all { min-height: 44px; margin: .2rem 0 0 -.2rem; padding: 0 .2rem; border: 0; background: none; color: #ffe9a8; font-weight: 600; }
  .ask { margin: .4rem 1rem .2rem; padding: .8rem 1rem .4rem; border-radius: 16px; background: #141947; text-align: center; } .ask p { margin: 0; } .ask .choose { justify-content: center; } .ask .plain { margin: 0; }
  .todo ul li { border-bottom: 1px solid #1f2560; } .todo ul li label { border-bottom: 0; padding-bottom: .1rem; }
  .todo ul li .remind { display: block; min-height: 40px; margin: 0 0 .3rem 2.3rem; padding: 0 .2rem; border: 0; background: none; color: #ffe9a8; font-size: .9375rem; font-weight: 600; }
  .todo .note { min-height: 1.4em; color: #c3c7f2; font-size: .9375rem; }
  .made { margin-top: 2rem; color: #c3c7f2; font-size: .9375rem; }
  .todo { background: #0a0d2c; transition: opacity .35s; }
  .todo.on { opacity: 1; }
  .todo h2 { margin-top: .8rem; text-align: left; }
  .todo .span { margin: .3rem 0 1.4rem; color: #c3c7f2; }
  .todo ul { margin: 0; padding: 0; list-style: none; }
  .todo li label { display: flex; gap: .9rem; align-items: flex-start; padding: .7rem 0; border-bottom: 1px solid #1f2560; cursor: pointer; }
  .todo input { flex: none; width: 1.6rem; height: 1.6rem; margin: .1rem 0 0; accent-color: #ffe9a8; }
  .todo li small { display: block; color: #c3c7f2; font-size: .9375rem; }
  .todo li.done span { color: #8f94c8; text-decoration: line-through; }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; } :host { transition: none; } }`;

  const HTML = `
  <div class="app">
    <header class="top"><div class="row"><h1>What keeps coming back</h1><button type="button" class="plain done" hidden>Done</button></div><p class="when"></p><p class="about"></p></header>
    <main class="scroller"><div class="world"></div></main>
    <footer>
      <div class="ask" hidden><p></p><div class="choose"><button type="button" class="plain join">Join them</button><button type="button" class="plain apart">Keep apart</button></div></div>
      <p class="hint" aria-live="polite">Touch one to go into it.</p>
      <div class="doors"><button type="button" class="todos">Just the to-dos</button></div>
      <div class="times" role="group" aria-label="How far back"><button type="button" data-days="-1">Since last time</button><button type="button" data-days="30">Month</button><button type="button" data-days="91">3 months</button><button type="button" data-days="0">All</button></div>
    </footer>
  </div>
  <section class="sheet read" role="dialog" aria-label="One story" aria-hidden="true">
    <div class="bar"><button type="button" class="plain back">‹ Back to the map</button></div>
    <div class="head"><h2></h2><p class="span"></p><div class="name"></div></div>
    <div class="body"><div class="lines-box"></div><p class="made">Maya and her lines are made up. Claude grouped her lines once, up to 1 December. Since then it has only placed each new line in a story, or left it out.</p></div>
  </section>
  <section class="sheet todo" role="dialog" aria-label="Just the to-dos" aria-hidden="true">
    <div class="bar"><button type="button" class="plain back-todo">‹ Back to the map</button></div>
    <h2>Just the to-dos</h2>
    <p class="span">From your notes in the last two weeks. Ticking one doesn't change your notes.</p>
    <ul></ul>
    <p class="note" aria-live="polite"></p>
  </section>
  <span class="measure" aria-hidden="true"></span>`;

  // Small helpers: dates, words, a spring with no bounce, and one loop that sleeps when nothing moves.
  const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text != null) x.textContent = text; return x; };
  const noon = d => new Date(d + 'T12:00Z').getTime(), iso = t => new Date(t).toISOString().slice(0, 10), addDays = (d, k) => iso(noon(d) + k * 864e5);
  const apart = (a, b) => Math.round(Math.abs(noon(b) - noon(a)) / 864e5);
  const date = d => new Date(noon(d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const times = k => k === 1 ? 'once' : k === 2 ? 'twice' : k + ' times', cap = s => s[0].toUpperCase() + s.slice(1);
  const clamp = x => Math.max(0, Math.min(1, x)), ease = x => x * x * (3 - 2 * x);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function spring(value = 0, k = 30) {
    const s = { value, to: value, v: 0 };
    s.step = dt => { s.v += (-k * (s.value - s.to) - 2 * Math.sqrt(k) * s.v) * dt; s.value += s.v * dt; if (Math.abs(s.value - s.to) < 1e-3 && Math.abs(s.v) < 1e-3) { s.value = s.to; s.v = 0; } return s.value; };
    s.moving = () => s.value !== s.to || s.v !== 0; return s;
  }
  const jobs = new Set(); let last = 0, running = false;
  function loop(t) { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; for (const j of [...jobs]) if (j(dt) === false) jobs.delete(j); running = jobs.size > 0; if (running) requestAnimationFrame(loop); }
  const every = job => { jobs.add(job); if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } };

  function mount(host, { inDay = false, onClose = () => {}, openDay = null, canOpen = () => true } = {}) {
    const J = window.JOURNAL, { lines } = J, END = J.yesterday, dayOf = n => lines[n - 1][0];
    // Her own tags (#saying-yes in a line) are certain; Claude's stories are guesses. A tag takes over the story it
    // shares most lines with (the way Google Photos lets you name a group once): her tagged lines are in it for sure,
    // and the story's other lines are offered under "These sound like it too", to Add or say Not this. Kept on this phone.
    const S = J.store || 'mindspace.demo', load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
    const CHOSEN = S + '.tags', chosen = load(CHOSEN), keep = () => { try { localStorage.setItem(CHOSEN, JSON.stringify(chosen)); } catch {} };
    // What else she said, kept on this phone: names she gave Claude's stories, lines that don't belong, and her answer to Claude's one question.
    const MINE = S + '.mine', mine = Object.assign({ names: {}, out: {}, asked: {} }, load(MINE)), keepMine = () => { try { localStorage.setItem(MINE, JSON.stringify(mine)); } catch {} };
    const stories = J.stories.map(s => ({ key: s.words, words: mine.names[s.words] || s.words, named: !!mine.names[s.words], lines: s.lines.filter(n => !(mine.out[s.words] || []).includes(n)) })), tagged = {};
    // Claude's one question (from placing new lines): two stories that might be one. Asked once; if she joined them, they stay joined.
    const ASK = J.ask && J.ask.join && J.ask.join.every(i => stories[i]) ? J.ask.join : null, askKey = ASK ? ASK.map(i => stories[i].key).join(' + ') : '';
    if (ASK && mine.asked[askKey] === 'join') { const [a, b] = ASK; stories[a].lines = [...new Set([...stories[a].lines, ...stories[b].lines])].sort((x, y) => x - y); stories[b].gone = true; }
    lines.forEach(([, w], k) => { for (const m of w.matchAll(/#([\p{L}\d][\p{L}\d_-]*)/gu)) (tagged[m[1].toLowerCase()] ||= []).push(k + 1); });
    for (const [tag, ns] of Object.entries(tagged)) {
      let best = -1, most = 0; stories.forEach((st, i) => { const o = st.tag ? 0 : ns.filter(n => st.lines.includes(n)).length; if (o > most) { most = o; best = i; } });
      const ch = chosen[tag] ||= { add: [], no: [] }, pool = best >= 0 ? stories[best].lines : [];
      const st = { key: '#' + tag, words: '#' + tag.replace(/-/g, ' '), tag, mine: ns, lines: [...new Set([...ns, ...ch.add])].sort((a, b) => a - b), sounds: pool.filter(n => !ns.includes(n) && !ch.add.includes(n) && !ch.no.includes(n)) };
      best >= 0 ? stories[best] = st : stories.push(st);
    }
    const LOOKED = addDays(END, -7); // the demo pretends she last looked a week before her last line
    const root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${CSS}</style>${HTML}`;
    const $ = s => root.querySelector(s), scroller = $('.scroller'), world = $('.world'), read = $('.read'), todo = $('.todo'), measure = $('.measure'), hint = $('.hint');
    const fades = [$('.top'), $('footer')];
    if (inDay) $('.done').hidden = false;
    if (J.placedFrom) $('.made').textContent = `Maya and her lines are made up. Claude grouped her lines once, up to ${date(addDays(dayOf(J.placedFrom), -1))}. Since then it has only placed each new line in a story, or left it out.`;

    // Which stories come up together: they share a line, or two of their lines fall on the same day or the next.
    const links = []; stories.forEach((a, i) => stories.forEach((b, j) => { if (j <= i || a.gone || b.gone) return; let s = 0; for (const x of a.lines) for (const y of b.lines) if (x === y || apart(dayOf(x), dayOf(y)) <= 1) s++; if (s) links.push({ i, j, s }); }));
    const strongest = Math.max(1, ...links.map(l => l.s)), DR = 140;
    const C = stories.map((s, i) => {
      const b = el('button', 'c'); b.type = 'button'; const disc = el('span', 'disc'), label = el('span', 'label'), inner = el('span');
      Object.assign(disc.style, { width: 2 * DR + 'px', height: 2 * DR + 'px', left: -DR + 'px', top: -DR + 'px' });
      label.append(inner); b.append(disc, label); world.append(b); b.onclick = () => openStory(i);
      return { s, b, disc, label, inner, x: spring(), y: spring(), r: spring(), a: spring(), now: [], before: [] };
    });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'links'); svg.setAttribute('aria-hidden', 'true'); world.prepend(svg);
    const L = links.map(l => { const e = document.createElementNS(svg.namespaceURI, 'line'); e.setAttribute('stroke-width', .75 + 1.5 * l.s / strongest); svg.append(e); return { ...l, e, full: .06 + .2 * l.s / strongest }; });

    // The chosen time. -1 is "since last time": only stories with new lines, at most five, newest first.
    const startOf = d => d === -1 ? addDays(LOOKED, 1) : d ? addDays(END, -(d - 1)) : '0';
    const NAME = d => d === -1 ? `since ${date(LOOKED)}` : d === 30 ? 'in the last month' : d === 91 ? 'in the last 3 months' : '';
    const say = c => [c.s.words, times(c.now.length)];
    const fill = (box, [w, n]) => box.replaceChildren(el('span', '', w), el('small', '', n));
    const needs = {};
    function need(parts) { // the smallest circle her words fit in at full size: the words never shrink, the circle grows
      const k = parts.join('|'); if (needs[k]) return needs[k]; fill(measure, parts); let lo = 26, hi = 170;
      while (hi - lo > 1) { const r = (lo + hi) / 2; measure.style.width = 1.6 * r + 'px'; (measure.offsetHeight <= 1.5 * r && measure.scrollWidth <= 1.6 * r + 1) ? hi = r : lo = r; }
      return needs[k] = hi;
    }
    function place(d) {
      const W = scroller.clientWidth, H0 = scroller.clientHeight - 10, start = startOf(d); curStart = start;
      C.forEach(c => { c.now = c.s.lines.filter(n => dayOf(n) >= start && dayOf(n) <= END); c.before = c.s.lines.filter(n => dayOf(n) < start); });
      let on = C.map((c, i) => c.now.length && !c.s.gone ? i : -1).filter(i => i >= 0);
      if (d === -1) on = on.sort((a, b) => dayOf(C[b].now.at(-1)) < dayOf(C[a].now.at(-1)) ? -1 : 1).slice(0, 5);
      // One scale for every time: sizes are set against the biggest story of all, so a circle in Month and in All can be compared.
      const most = Math.max(1, ...C.filter(c => !c.s.gone).map(c => c.s.lines.filter(n => dayOf(n) <= END).length)), unit = W / 7.5;
      // First the circles give up some of their extra size (never the room for her words); only then does the map get taller and scroll.
      for (const [f, h] of [[1, 1], [.85, 1], [.7, 1], [.55, 1], [.45, 1], [.7, 1.15], [.7, 1.32], [.7, 1.52], [.7, 1.75], [.7, 2], [.7, 2.3], [.7, 2.65], [.7, 3]]) {
        const R = {}; for (const i of on) R[i] = Math.min(W * .46, Math.max(need(say(C[i])), unit * f * (.55 + 1.15 * Math.sqrt(C[i].now.length / most))));
        const H = H0 * h, P = arrange(on, R, W, H);
        if (P.fits || h === 3) { // close the empty space above and below, and centre them when they fit on the screen
          const lo = Math.min(...on.map(i => P[i][1] - R[i])), hi = Math.max(...on.map(i => P[i][1] + R[i])), span = hi - lo + 12, Hs = Math.max(H0, span), dy = (Hs - span) / 2 + 6 - lo;
          for (const i of on) P[i][1] += dy; return { on, R, P, H: Hs, start };
        }
      }
    }
    function arrange(on, R, W, H) {
      const P = {}, pad = 14;
      on.slice().sort((a, b) => C[b].now.length - C[a].now.length || a - b).forEach((i, k) => { const a = k * 2.39996, d = k ? 40 + 52 * Math.sqrt(k) : 0; P[i] = [W / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d]; });
      const ls = links.filter(l => P[l.i] && P[l.j]);
      for (let step = 0; step < 500; step++) {
        for (const { i, j, s } of ls) { const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || 1, want = R[i] + R[j] + pad, f = (d - want) * .004 * Math.min(s, 4); if (d > want) { P[i][0] += dx / d * f; P[i][1] += dy / d * f; P[j][0] -= dx / d * f; P[j][1] -= dy / d * f; } }
        for (const i of on) for (const j of on) { if (j <= i) continue; const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || .1, want = R[i] + R[j] + pad; if (d < want) { const f = (want - d) / 2; P[i][0] -= dx / d * f; P[i][1] -= dy / d * f; P[j][0] += dx / d * f; P[j][1] += dy / d * f; } }
        for (const i of on) { const p = P[i], z = R[i]; if (step < 440) { p[0] += (W / 2 - p[0]) * .01; p[1] += (H / 2 - p[1]) * .01; } p[0] = Math.max(z + 4, Math.min(W - z - 4, p[0])); p[1] = Math.max(z + 4, Math.min(H - z - 4, p[1])); }
      }
      // Last, only push apart: nothing pulls any more, so whatever still touches gets room.
      for (let step = 0; step < 300; step++) {
        for (const i of on) for (const j of on) { if (j <= i) continue; const dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], d = Math.hypot(dx, dy) || .1, want = R[i] + R[j] + pad; if (d < want) { const f = (want - d) / 2 + .5; P[i][0] -= dx / d * f; P[i][1] -= dy / d * f; P[j][0] += dx / d * f; P[j][1] += dy / d * f; } }
        for (const i of on) { const p = P[i], z = R[i]; p[0] = Math.max(z + 4, Math.min(W - z - 4, p[0])); p[1] = Math.max(z + 4, Math.min(H - z - 4, p[1])); }
      }
      P.fits = on.every(i => on.every(j => i === j || Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) >= R[i] + R[j] + 6));
      return P;
    }

    // Changing the time: words fade out, circles ease to their new places, words fade back in.
    let days = -1, first = true, at = -1, shown = [], fromDay = null, curStart = '0', changed = false; const seen = new Set();
    function show(d) {
      days = d; root.querySelectorAll('.times button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.days === d));
      asking(); const { on, R, P, H, start } = place(d); shown = on;
      world.style.height = H + 'px'; scroller.scrollTo({ top: 0, behavior: first || still ? 'auto' : 'smooth' });
      $('.when').textContent = d === -1 ? `Since you last looked, on ${date(LOOKED)}` : d ? `${date(start)} to ${date(END)}` : `All ${lines.length} lines since ${date(lines[0][0])}`;
      $('.about').textContent = d && on.length && on.every(i => C[i].before.length) ? "These are things you've written about before." : '';
      C.forEach((c, i) => {
        const vis = on.includes(i); c.b.classList.add('fade'); c.b.tabIndex = vis ? 0 : -1; c.b.setAttribute('aria-hidden', !vis);
        if (vis) { if (c.a.value < .05 || first) { c.x.value = P[i][0]; c.y.value = P[i][1]; } c.x.to = P[i][0]; c.y.to = P[i][1]; c.r.to = R[i]; c.a.to = 1; }
        else { c.r.to = 0; c.a.to = 0; }
        if (still) for (const k of ['x', 'y', 'r', 'a']) c[k].value = c[k].to;
      });
      setTimeout(() => C.forEach((c, i) => {
        if (!on.includes(i)) return; fill(c.inner, say(c));
        Object.assign(c.label.style, { width: 1.6 * R[i] + 'px', height: 2 * R[i] + 'px', left: -.8 * R[i] + 'px', top: -R[i] + 'px' });
        c.b.classList.remove('fade');
      }), still || first ? 0 : 380);
      ending(); first = false; every(tick);
    }
    // The end of a review: once every story since last time has been read.
    function ending() {
      C.forEach((c, i) => c.b.classList.toggle('seen', days === -1 && seen.has(i)));
      const done = days === -1 && shown.length && shown.every(i => seen.has(i));
      hint.classList.toggle('end', !!done);
      hint.textContent = done ? `That's what came back since ${date(LOOKED)}.` : !shown.length ? 'Nothing new since then.' : seen.size ? '' : 'Touch one to go into it.';
      hint.hidden = !hint.textContent;
    }
    // Claude's one question sits above the hint until she answers. Set before the map is measured, so the circles fit around it.
    function asking() {
      const q = $('.ask'); q.hidden = !(ASK && !mine.asked[askKey] && !C[ASK[1]].s.gone);
      if (!q.hidden) q.querySelector('p').textContent = `These two might be one story: “${C[ASK[0]].s.words}” and “${C[ASK[1]].s.words}”. Join them?`;
    }
    function answer(join) {
      mine.asked[askKey] = join ? 'join' : 'apart'; keepMine();
      if (join) { const [a, b] = ASK; C[a].s.lines = [...new Set([...C[a].s.lines, ...C[b].s.lines])].sort((x, y) => x - y); C[b].s.gone = true; }
      show(days);
    }
    $('.join').onclick = () => answer(true); $('.apart').onclick = () => answer(false);

    // One loop moves everything. Going in has three steps, so there is only ever one set of words to read:
    // everything else fades, then the circle opens into a dome, then the story's words appear.
    const z = spring(0, 22); let from = null;
    function tick(dt) {
      let moving = false;
      if (!still) z.step(dt); else z.value = z.to; moving ||= z.moving();
      const v = z.value, out = clamp(1 - v / .3), m = ease(clamp((v - .2) / .6)), inn = clamp((v - .75) / .25);
      for (const c of C) {
        for (const k of ['x', 'y', 'r', 'a']) { if (!still) c[k].step(dt); else c[k].value = c[k].to; moving ||= c[k].moving(); }
        c.b.style.transform = `translate3d(${c.x.value}px, ${c.y.value}px, 0)`;
        c.disc.style.transform = `scale(${Math.max(0, c.r.value) / DR})`;
        c.b.style.opacity = clamp(c.a.value) * (at < 0 || C[at] === c ? 1 : out);
        c.b.style.visibility = c.a.value < .01 && c.a.to === 0 ? 'hidden' : '';
        if (at >= 0) c.label.style.opacity = out;
      }
      for (const l of L) {
        const a = C[l.i], b = C[l.j], dx = b.x.value - a.x.value, dy = b.y.value - a.y.value, d = Math.hypot(dx, dy) || 1, ra = a.r.value, rb = b.r.value;
        l.e.setAttribute('x1', a.x.value + dx / d * ra); l.e.setAttribute('y1', a.y.value + dy / d * ra); l.e.setAttribute('x2', b.x.value - dx / d * rb); l.e.setAttribute('y2', b.y.value - dy / d * rb);
        l.e.style.opacity = d > ra + rb ? l.full * Math.min(a.a.value, b.a.value) * out : 0;
      }
      if (at >= 0) {
        const c = C[at], W = scroller.clientWidth, S = 1 + m * ((W * .62) / Math.max(1, c.r.value) - 1);
        const cx = from.left + c.x.value, cy = from.top + c.y.value, tx = W / 2, ty = innerHeight * .01 - read.scrollTop;
        world.style.transform = `translate3d(${(cx + (tx - cx) * m) - from.left - c.x.value * S}px, ${(cy + (ty - cy) * m) - from.top - c.y.value * S}px, 0) scale(${S})`;
        read.style.opacity = inn; fades.forEach(f => f.style.opacity = out);
        // Back on the map: done once it looks done.
        if (z.to === 0 && z.value < .004) { z.value = 0; z.v = 0; world.style.transform = ''; C.forEach(o => o.label.style.opacity = ''); fades.forEach(f => f.style.opacity = ''); read.style.opacity = 0; at = -1; root.querySelector('.app').classList.remove('going'); ending(); if (changed) { changed = false; show(days); } }
      }
      return moving;
    }

    // Going into a story: the lines from the chosen time first, then "Earlier", with how long ago.
    function openStory(i, back) {
      if (z.to === 1) return;
      if (z.value > 0) { z.value = 0; z.v = 0; world.style.transform = ''; C.forEach(o => o.label.style.opacity = ''); fades.forEach(f => f.style.opacity = ''); read.style.opacity = 0; } // still gliding back: finish that at once
      const c = C[i], all = c.s.lines.filter(n => dayOf(n) <= END), firstDay = dayOf(all[0]);
      if (!shown.includes(i)) { show(0); } // from a day page: a story that isn't on this map opens from All
      if (back) C.forEach(o => ['x', 'y', 'r', 'a'].forEach(k => { o[k].value = o[k].to; o[k].v = 0; })); // from a day page the map isn't seen: start from where it will be
      const w = world.getBoundingClientRect(); from = { left: w.left, top: w.top }; at = i; z.to = 1; fromDay = back || null; seen.add(i); whole = false;
      root.querySelector('.app').classList.add('going');
      $('.back').textContent = fromDay ? `‹ Back to ${date(fromDay)}` : '‹ Back to the map';
      $('.read h2').textContent = c.s.words;
      naming(i);
      fillStory(i); $('.read .span').textContent = spanOf(i);
      read.scrollTop = 0; read.classList.remove('scrolled'); read.classList.add('on'); read.removeAttribute('aria-hidden');
      $('.back').focus({ preventScroll: true }); every(tick);
    }
    // Inside a story: first two moments, its first line and its latest, with nothing between; then "See all 16 lines".
    let whole = false;
    function spanOf(i) {
      const c = C[i], all = c.s.lines.filter(n => dayOf(n) <= END), firstDay = dayOf(all[0]);
      return !days ? `${cap(times(all.length))} since ${date(firstDay)}.` : `${cap(times(c.now.length))} ${NAME(days)}. ` + (c.before.length ? `${cap(times(all.length))} since ${date(firstDay)}.` : `It's new ${NAME(days)}.`);
    }
    function fillStory(i) {
      const c = C[i], all = c.s.lines.filter(n => dayOf(n) <= END), box = $('.lines-box');
      c.now = all.filter(n => dayOf(n) >= curStart); c.before = all.filter(n => dayOf(n) < curStart);
      if (!whole && all.length >= 3) {
        box.replaceChildren(list([all[0], all.at(-1)], false, i));
        const more = el('button', 'all', `See all ${all.length} lines`); more.type = 'button'; more.onclick = () => { whole = true; const y = read.scrollTop; fillStory(i); read.scrollTop = y; }; box.append(more);
      } else {
        box.replaceChildren(list(days ? c.now : all, false, i));
        if (days && c.before.length) box.append(el('h3', '', 'Earlier'), list(c.before, true, i));
      }
      if (!c.s.sounds || !c.s.sounds.length) return;
      // Lines Claude thinks belong to her tag. She says yes or no; it's her tag.
      const ol = el('ol', 'lines sounds'); box.append(el('h3', '', 'These sound like it too'), ol);
      c.s.sounds.filter(n => dayOf(n) <= END).forEach(n => {
        const li = el('li'), row = el('div', 'choose'), yes = el('button', 'plain', 'Add'), no = el('button', 'plain', 'Not this');
        yes.type = no.type = 'button'; li.append(el('small', '', date(dayOf(n))), lines[n - 1][1], row); row.append(yes, no); ol.append(li);
        const pick = add => { const ch = chosen[c.s.tag]; (add ? ch.add : ch.no).push(n); keep(); c.s.sounds = c.s.sounds.filter(x => x !== n); if (add) c.s.lines = [...c.s.lines, n].sort((a, b) => a - b); changed = true; const y = read.scrollTop; fillStory(i); read.scrollTop = y; $('.read .span').textContent = spanOf(i); };
        yes.onclick = () => pick(true); no.onclick = () => pick(false);
      });
    }
    // "This line doesn't belong": touch a line, then say so. Never offered on the lines she tagged herself (that's her note to change).
    function takeOut(i, n) {
      const s = C[i].s;
      if (s.tag) { const ch = chosen[s.tag]; ch.add = ch.add.filter(x => x !== n); if (!ch.no.includes(n)) ch.no.push(n); keep(); }
      else { (mine.out[s.key] ||= []).push(n); keepMine(); }
      s.lines = s.lines.filter(x => x !== n); changed = true;
      const y = read.scrollTop; fillStory(i); read.scrollTop = y; $('.read .span').textContent = spanOf(i);
    }
    // Naming one of Claude's stories in her own words, once. Her tags already are her names.
    function naming(i) {
      const s = C[i].s, box = $('.name'); box.replaceChildren();
      if (s.tag) return;
      const b = el('button', 'plain', s.named ? 'Change the name' : 'Name it'); b.type = 'button'; box.append(b);
      b.onclick = () => {
        const f = el('form'), inp = el('input'), ok = el('button', 'plain', 'Save'); inp.value = s.named ? s.words : ''; inp.placeholder = s.words; inp.maxLength = 40; inp.setAttribute('aria-label', 'Name this story'); ok.type = 'submit';
        f.append(inp, ok); box.replaceChildren(f); inp.focus();
        f.onsubmit = e => { e.preventDefault(); const w = inp.value.trim(); if (w) { mine.names[s.key] = w; s.words = w; s.named = true; keepMine(); $('.read h2').textContent = w; fill(C[i].inner, say(C[i])); changed = true; } naming(i); };
      };
    }
    function list(ns, old, i) {
      const ol = el('ol', 'lines'), s = i == null ? null : C[i].s;
      ns.forEach((n, k) => {
        if (k) { const g = apart(dayOf(ns[k - 1]), dayOf(n)), w = Math.round(g / 7); if (w >= 1) ol.append(el('li', 'gap', w >= 9 ? `${Math.round(g / 30.4)} months later` : `${w} ${w === 1 ? 'week' : 'weeks'} later`)); }
        const d = dayOf(n), g = apart(d, J.today), ago = g < 14 ? `${g} days ago` : g < 60 ? `${Math.round(g / 7)} weeks ago` : `${Math.round(g / 30.4)} months ago`;
        const li = el('li'), when = el('small');
        // Inside the day page, the date opens that day (when the day page can show it).
        if (openDay && canOpen(d)) { const b = el('button', 'date', date(d)); b.type = 'button'; b.setAttribute('aria-label', `Open ${date(d)}`); b.onclick = () => { hide(); setTimeout(() => openDay(d), still ? 0 : 380); }; when.append(b); } else when.append(date(d));
        if (old) when.append(` · ${ago}`);
        li.append(when);
        if (s && !(s.mine || []).includes(n)) {
          const t = el('button', 'line', lines[n - 1][1]), out = el('button', 'out', "This line doesn't belong"); t.type = out.type = 'button'; out.hidden = true; t.setAttribute('aria-expanded', 'false');
          t.onclick = () => { out.hidden = !out.hidden; t.setAttribute('aria-expanded', String(!out.hidden)); }; out.onclick = () => takeOut(i, n);
          li.append(t, out);
        } else li.append(lines[n - 1][1]);
        ol.append(li);
      });
      return ol;
    }
    function closeStory() { if (fromDay) return hide(); ending(); if (changed && at >= 0) fill(C[at].inner, say(C[at])); z.to = 0; read.classList.remove('on'); read.setAttribute('aria-hidden', 'true'); every(tick); }
    read.addEventListener('scroll', () => { read.classList.toggle('scrolled', read.scrollTop > 30); every(tick); }, { passive: true });
    $('.back').onclick = closeStory;

    // Just the to-dos: lines Claude found that say something still to do, from the last two weeks. A tick is kept on this phone only.
    const TICK = S + '.ticked', ticked = () => { try { return JSON.parse(localStorage.getItem(TICK)) || {}; } catch { return {}; } };
    function openTodos() {
      const ul = todo.querySelector('ul'), t = ticked(), since = addDays(END, -13); ul.replaceChildren();
      J.todos.filter(n => dayOf(n) >= since && dayOf(n) <= END).forEach(n => {
        const key = dayOf(n) + ' ' + lines[n - 1][1], li = el('li'), lab = el('label'), box = el('input'), text = el('span');
        box.type = 'checkbox'; box.checked = !!t[key]; li.classList.toggle('done', box.checked);
        text.append(lines[n - 1][1], el('small', '', date(dayOf(n))));
        box.onchange = () => { const k = ticked(); box.checked ? k[key] = 1 : delete k[key]; try { localStorage.setItem(TICK, JSON.stringify(k)); } catch {} li.classList.toggle('done', box.checked); };
        // Add to Reminders: the phone's share sheet, where Reminders is one of the choices. Without one, it's copied to paste.
        const r = el('button', 'remind', 'Add to Reminders'); r.type = 'button'; r.setAttribute('aria-label', 'Add to Reminders: ' + lines[n - 1][1]);
        r.onclick = async () => { const t = lines[n - 1][1], note = todo.querySelector('.note');
          if (navigator.share) { try { await navigator.share({ text: t }); } catch {} return; }
          try { await navigator.clipboard.writeText(t); note.textContent = 'Copied. Paste it into Reminders.'; } catch { note.textContent = 'This browser can\'t share it. Copy the line by hand.'; } };
        lab.append(box, text); li.append(lab, r); ul.append(li);
      });
      if (!ul.children.length) ul.append(el('li', '', 'Nothing to do in the last two weeks.'));
      todo.querySelector('.note').textContent = ''; todo.scrollTop = 0; todo.classList.add('on'); todo.removeAttribute('aria-hidden'); todo.querySelector('.back-todo').focus({ preventScroll: true });
    }
    const closeTodos = () => { todo.classList.remove('on'); todo.setAttribute('aria-hidden', 'true'); };
    $('.todos').onclick = openTodos; $('.back-todo').onclick = closeTodos;

    // Opening and closing the whole Review (inside the day page it lies over it).
    function showAll() { host.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('on'))); }
    function hide() {
      host.classList.remove('on'); closeTodos();
      setTimeout(() => { host.hidden = true; z.value = z.to = 0; at = -1; read.classList.remove('on'); read.style.opacity = 0; world.style.transform = ''; fades.forEach(f => f.style.opacity = ''); C.forEach(o => o.label.style.opacity = ''); root.querySelector('.app').classList.remove('going'); onClose(); }, still ? 0 : 360);
    }
    $('.done').onclick = hide;
    addEventListener('keydown', e => { if (e.key !== 'Escape' || host.hidden) return; todo.classList.contains('on') ? closeTodos() : at >= 0 ? closeStory() : inDay && hide(); });
    root.querySelectorAll('.times button').forEach(b => b.onclick = () => { if (+b.dataset.days !== days && z.to === 0) show(+b.dataset.days); });
    let resized; addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => { if (!host.hidden && at < 0) { first = true; show(days); } }, 250); });

    let ready = false; const start = () => { if (!ready) { ready = true; show(-1); } };
    return {
      open() { showAll(); requestAnimationFrame(start); },
      openStory(i, back) { showAll(); requestAnimationFrame(() => { start(); setTimeout(() => openStory(i, back), 60); }); },
      storyOf: n => C.map((c, i) => c.s.lines.includes(n) && !c.s.gone ? i : -1).filter(i => i >= 0),
      words: i => C[i].s.words,
    };
  }
  window.MSReview = { mount };
})();
