/* 2027 ONE STORY 통독표 — Service Worker
 * 오프라인 우선 + 백그라운드 갱신 (stale-while-revalidate)
 * - 모든 경로는 sw.js 기준 상대 경로라 GitHub Pages 하위 경로(/<repo>/)에서도 동작합니다.
 * - index.html 등을 고친 뒤에는 아래 CACHE_NAME의 버전을 올려 주세요. (예: v1 -> v2)
 */
const CACHE_NAME = 'one-story-2027-v1';
const CACHE_PREFIX = 'one-story-2027-';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-512-maskable.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' })))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  const isNavigate = req.mode === 'navigate';

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((cached) => {
        const network = fetch(req).then((res) => {
          if (res && res.ok && res.type === 'basic') {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        }).catch(() => null);

        if (cached) {
          event.waitUntil(network);
          return cached;
        }
        return network.then((res) => {
          if (res) return res;
          if (isNavigate) {
            return cache.match('./index.html').then((fallback) =>
              fallback || new Response(
                '<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>통독표</title><p style="font-family:sans-serif;padding:24px">지금은 오프라인이고 저장된 화면이 없어요. 연결된 뒤 다시 열어 주세요.</p></html>',
                { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
              )
            );
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
    )
  );
});
