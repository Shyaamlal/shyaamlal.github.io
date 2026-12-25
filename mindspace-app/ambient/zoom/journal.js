// Maya's made-up journal (stories.js), moved in time so her last line is always yesterday.
// So the demo reads the same whatever day it's opened, and the dates match the phone's own calendar.
(() => {
  const M = window.MAYA, iso = t => new Date(t).toISOString().slice(0, 10), noon = d => new Date(d + 'T12:00Z').getTime();
  const now = new Date(), today = iso(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12)), yesterday = iso(noon(today) - 864e5);
  const shift = Math.round((noon(yesterday) - noon(M.lines.at(-1)[0])) / 864e5);
  window.JOURNAL = {
    lines: M.lines.map(([d, w]) => [iso(noon(d) + shift * 864e5), w]),
    stories: M.stories, todos: M.todos || [], today, yesterday,
    version: M.made + ':' + M.lines.length,
  };
})();
