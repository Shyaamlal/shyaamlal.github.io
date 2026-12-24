// Lets Mindspace open with no signal. Asks the network first, so a new version shows as soon as there is one.
const CACHE = 'mindspace-day-4';
const FILES = ["./","./manifest.json","./start.js","./icon-192.png","./icon-180.png","./theme-init.js","./talk.js","./talk.css","./sky.js","./sky.css","./assets/index-j4ij2pVM.js","./assets/rolldown-runtime-DORIDg_-.js","./assets/utils-CzDMDLnv.js","./assets/parse-CnnJbbcM.js","./assets/schemas-Ca5qMqWM.js","./assets/coerce-B7l5lbcz.js","./assets/services-provider-CHl5kHUy.js","./assets/dist-YGXypq0-.js","./assets/dist-DIunFq74.js","./assets/preload-helper-DyD_KTwo.js","./assets/dist-jro9kUtM.js","./assets/src-Bs7mJAlY.js","./assets/use-store-X2S2tj8U.js","./assets/graph-names-CKnrsUTs.js","./assets/src-CMBy_5i7.js","./assets/useRenderElement-caR7TYyF.js","./assets/button-C26lBBL_.js","./assets/react-dom-C2df6ukA.js","./assets/boot-0yNr4H4l.js","./assets/QueryClientProvider-DF-qeEKf.js","./assets/dist-BGdRlqbo.js","./assets/dist-BRAD4D-U.js","./assets/keymap-D8t9SIAn.js","./assets/shortcuts-DTwnMfd8.js","./assets/flag-Cu_Bt0fJ.js","./assets/settings-provider-BwRTP_pd.js","./assets/index-BRLY8hq2.css"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mindspace-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Built files never change under the same name, so the saved copy is as good as a new one.
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  const fresh = () => fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; });
  e.respondWith(u.pathname.includes('/assets/') ? saved().then(r => r || fresh()) : fresh().catch(() => saved().then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
