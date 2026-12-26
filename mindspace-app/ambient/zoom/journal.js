// Maya's made-up journal (stories.js), moved in time so her last line is always yesterday.
// So the demo reads the same whatever day it's opened, and the dates match the phone's own calendar.
(() => {
  const M = window.MAYA, iso = t => new Date(t).toISOString().slice(0, 10), noon = d => new Date(d + 'T12:00Z').getTime();
  const now = new Date(), today = iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12)), yesterday = iso(noon(today) - 864e5);
  // The tags Maya wrote on her own lines (made up, like her). Added here, so Claude's answer in stories.js stays as it came.
  const TAGS = { 'My sister asked to borrow money again. I said yes before I knew what I thought.': 'saying-yes', "Mum asked if I'd host New Year. I said yes before I knew what I thought.": 'saying-yes' };
  const shift = Math.round((noon(yesterday) - noon(M.lines.at(-1)[0])) / 864e5);
  window.JOURNAL = {
    lines: M.lines.map(([d, w]) => [iso(noon(d) + shift * 864e5), TAGS[w] ? `${w} #${TAGS[w]}` : w]),
    stories: M.stories, todos: M.todos || [], today, yesterday,
    version: M.made + ':' + M.lines.length + ':tags1', // change this when the journal changes, so the demo puts it in again
  };
})();
