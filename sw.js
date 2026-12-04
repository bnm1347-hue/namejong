/* 초록하루 Service Worker
   밭처럼 신호가 약한 곳에서도 화면이 열리도록 index.html 과 사진을 미리 담아 둔다.
   - 페이지·이미지 같은 우리 사이트 요청: 네트워크 먼저 → 실패하면 캐시
   - api/ 요청과 바깥 날씨(Open-Meteo 등): 손대지 않고 그대로 통과
   - 새 판을 올리면 CACHE 이름을 바꾸면 된다 */
const CACHE = 'naemojong-v12';
const CORE = ['./', './index.html', './privacy.html', './manifest.webmanifest', './icon.svg',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './assets/hero-garden.webp', './assets/my-garden-banner.webp',
  './assets/pest-leaf.webp', './assets/harvest-basket.webp',
  './assets/weather-banner.svg', './assets/watering-can.svg', './assets/seedling.webp'];
const CROPS = ['baechu','sangchu','sigeumchi','kkaennip','buchu','daepa','yeolmu','ssukgat','gochu','tomato',
  'oi','hobak','gaji','kong','oksusu','gamja','goguma','mu','danggeun','yangpa','maneul','chamkkae','deulkkae',
  'gam','daechu','sagwa','bae','podo','maesil','blueberry','boksunga','jadu','muhwagwa','bam','ttalgi','subak',
  'chamoe','pimang','jjokpa','cheonggyeongchae','keil','geundae','auk'];
const ASSETS = CROPS.map(id => './assets/crops/' + id + '.webp');

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => Promise.all(CORE.concat(ASSETS).map(url => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                     /* 저장 요청은 건드리지 않는다 */
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;      /* 바깥 날씨 API 는 그대로 통과 */
  if (/(^|\/)api\//.test(url.pathname)) return;         /* 서버 API 는 캐시하지 않는다 */

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req)
        .then(hit => hit || caches.match('./index.html') || caches.match('./'))
        .then(hit => hit || new Response('오프라인이라 아직 불러오지 못했어요. 신호가 잡히면 다시 열어 주세요.',
          { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })))
  );
});
