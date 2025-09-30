const CACHE_NAME = 'dna-point-cache-v1';

// On install, pre-cache core resources
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll([
        '/',
        '/index.html'
      ]);
    })
  );
});

// The activate event is fired when the service worker is activated,
// and it's a good time to clean up old caches.
self.addEventListener('activate', event => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

self.addEventListener('fetch', event => {
  // We are not interested in POST requests or API calls to Supabase.
  // Let the browser handle these requests as it normally would.
  if (event.request.method !== 'GET' || event.request.url.startsWith('https://eeotixwvwphvcgysajys.supabase.co')) {
    // By simply returning, we let the request fall through to the browser's default fetch handler.
    return;
  }

  // Use a "Stale-while-revalidate" strategy for all other GET requests.
  // This strategy serves content from the cache immediately for speed,
  // then updates the cache with a fresh version from the network in the background.
  event.respondWith(
    caches.open(CACHE_NAME).then(cache => {
      return cache.match(event.request).then(response => {
        const fetchPromise = fetch(event.request).then(networkResponse => {
          // If we get a valid response from the network, update the cache.
          if (networkResponse && networkResponse.status === 200) {
            cache.put(event.request, networkResponse.clone());
          }
          return networkResponse;
        }).catch(err => {
          // The fetch failed, probably because of no network.
          // The initial `response` (from cache) will be used if it exists.
          console.warn('Network request failed, serving from cache if available.', err);
        });

        // Return the cached response if it exists, otherwise wait for the network response.
        // This makes the app feel fast and work offline.
        return response || fetchPromise;
      });
    })
  );
});
