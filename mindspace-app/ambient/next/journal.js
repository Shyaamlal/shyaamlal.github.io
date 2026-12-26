// Maya's made-up journal (stories.js), moved in time so her last line is always yesterday.
// So the page reads the same whatever day it's opened, and the dates match the phone's own calendar.
// This is the "next" copy (after the Sunday demo): its stories come from steady.mjs (grouped once up to 1 December,
// the later lines placed by Claude), it keeps what she does under mindspace.next.*, and Maya has two tags of her own.
(() => {
  const M = window.MAYA, iso = t => new Date(t).toISOString().slice(0, 10), noon = d => new Date(d + 'T12:00Z').getTime();
  const now = new Date(), today = iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12)), yesterday = iso(noon(today) - 864e5);
  // The tags Maya wrote on her own lines (made up, like her). Added here, so Claude's answer in stories.js stays as it came.
  const TAGS = {
    'My sister asked to borrow money again. I said yes before I knew what I thought.': 'saying-yes', "Mum asked if I'd host New Year. I said yes before I knew what I thought.": 'saying-yes',
    'I want to draw again. Properly, not in the margins of meeting notes.': 'drawing', 'Opened the good pencils. Drew the harbour from the window.': 'drawing',
  };
  const shift = Math.round((noon(yesterday) - noon(M.lines.at(-1)[0])) / 864e5);
  window.JOURNAL = {
    lines: M.lines.map(([d, w]) => [iso(noon(d) + shift * 864e5), TAGS[w] ? `${w} #${TAGS[w]}` : w]),
    stories: M.stories, todos: M.todos || [], ask: M.ask || null, placedFrom: M.placedFrom || 0, today, yesterday, store: 'mindspace.next',
    version: M.made + ':' + M.lines.length + ':next1', // change this when the journal changes, so the page puts it in again
  };
})();
