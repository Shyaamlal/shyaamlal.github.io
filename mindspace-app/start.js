// Lets the page open without signal, and asks the phone not to clear what's written here.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// Save every part this page has used, also the ones that loaded late.
const keep = () => caches.open('mindspace-day-3').then(async c => { for (const e of performance.getEntriesByType('resource')) if (e.name.startsWith(location.origin) && !(await c.match(e.name))) await c.add(e.name).catch(() => {}); }).catch(() => {});
addEventListener('load', () => { setTimeout(keep, 2000); setTimeout(keep, 8000); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
