// @ts-check
/// <reference lib="webworker" />
/// <reference lib="es2018" />

/*
 * Слово.Проповеди — service worker.
 *
 * Two jobs:
 *  1. Versioned app precache — at build time scripts/inject-sw-precache.mjs
 *     writes the dist file manifest and a content hash into BUILD_VERSION and
 *     PRECACHE_URLS below. On install the whole manifest is downloaded into a
 *     versioned bucket (`precache-v<hash>`); navigations and same-origin
 *     static assets are served cache-first from it, so normal opens never hit
 *     the server. Activation is user-driven: a new build installs into a NEW
 *     bucket and then WAITS in `waiting` (install never calls skipWaiting).
 *     The page (features/web-update) shows a confirmation modal when a
 *     waiting worker appears; on "Обновить" it posts { type: 'SKIP_WAITING' },
 *     the worker activates (activate drops the old buckets + clients.claim),
 *     the page reloads on controllerchange and serves the fresh build. The
 *     very first install (no controller yet) activates itself with no dialog.
 *  2. Offline audio — serve sermon audio from the Cache Storage bucket that
 *     AudioCacheService.web fills on an explicit "download". Uncached audio is
 *     streamed straight from the network, exactly like on native.
 *
 * Plain ES2018, no bundler. Registered from /public/index.html.
 * `@ts-check` above type-checks this file in the editor (it is excluded from the
 * project tsconfig); the reference libs pull in ServiceWorker + Cache typings.
 */

'use strict'

/** @typedef {ServiceWorkerGlobalScope} SW */
const sw = /** @type {SW & typeof globalThis} */ (
  /** @type {unknown} */ (self)
)

/**
 * @type {string} Cache bucket for downloaded sermon audio.
 * Keep in sync with AUDIO_CACHE_NAME in src/entities/offline-cache/lib/openAudioCache.ts.
 */
const AUDIO_CACHE = 'audio-cache-v1'

/**
 * @type {string} Absolute origin-root key inside the audio bucket holding the
 * commit manifest. Absolute on purpose: a relative key would resolve against
 * the current page route on the page side, so both sides pin the origin root.
 * Keep in sync with AUDIO_MANIFEST_KEY in
 * src/entities/offline-cache/lib/webCacheManifest.ts.
 */
const AUDIO_MANIFEST = sw.location.origin + '/__manifest__'

/** Build version, injected by scripts/inject-sw-precache.mjs at build time. */
const BUILD_VERSION = '__SW_BUILD_VERSION__'
/**
 * @type {string[]} Dist file manifest, injected at build time (a string in
 * source; dev never precaches).
 */
const PRECACHE_URLS = /** @type {string[]} */ (
  /** @type {unknown} */ ('__SW_PRECACHE_URLS__')
)

/** @type {string} Versioned cache bucket holding the current build's files. */
const PRECACHE = 'precache-v' + BUILD_VERSION

const AUDIO_EXT = /\.(mp3|m4a|aac|ogg|opus|wav|flac)(\?|$)/i
const DEV_HOSTS = ['localhost', '127.0.0.1']
/** @type {boolean} On the Metro dev host the SW only manages the audio cache. */
const isDev = DEV_HOSTS.indexOf(sw.location.hostname) !== -1

sw.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.resolve()
      .then(() => {
        if (isDev) return undefined
        // addAll is all-or-nothing: if any file fails to download, install
        // fails and the old SW keeps serving the old fully-cached version;
        // the next update check retries.
        return caches.open(PRECACHE).then((cache) =>
          cache.addAll(
            PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })),
          ),
        )
      }),
  )
})

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            // Never drop AUDIO_CACHE on a SW update — those are the user's downloads.
            // This also cleans up the legacy shell-cache-v1 bucket.
            .filter((key) => key !== PRECACHE && key !== AUDIO_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => sw.clients.claim()),
  )
})

// Activation is user-driven: the page asks the waiting worker to take over
// only after the user confirms the update dialog (features/web-update).
sw.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') sw.skipWaiting()
})

/**
 * Whether a request is for an audio file (media element or known extension).
 * @param {Request} request
 * @param {URL} url
 * @returns {boolean}
 */
function isAudioRequest(request, url) {
  return request.destination === 'audio' || AUDIO_EXT.test(url.pathname)
}

/**
 * Return a cached audio response, honouring a `Range` header when the body is
 * readable. Opaque (cross-origin, no-CORS) bodies can't be sliced, so they are
 * handed back whole — the media element copes fine.
 * @param {Request} request
 * @param {Response} cached
 * @returns {Promise<Response>}
 */
async function serveWithRange(request, cached) {
  const rangeHeader = request.headers.get('range')
  if (!rangeHeader || cached.type === 'opaque') return Promise.resolve(cached)

  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader)
  if (!match) return Promise.resolve(cached)

  const buffer = await cached.arrayBuffer()
  const total = buffer.byteLength
  const start = match[1] ? parseInt(match[1], 10) : 0
  let end = match[2] ? parseInt(match[2], 10) : total - 1
  if (Number.isNaN(start) || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': 'bytes */' + total },
    })
  }
  end = Math.min(end, total - 1)
  return new Response(buffer.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Type': cached.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
    },
  })
}

/**
 * Pass a media request through to the network, but fail fast when the device
 * is offline: a hanging fetch inside respondWith keeps WebKit's media loader
 * buffering forever instead of erroring.
 * @param {Request} request
 * @returns {Promise<Response>}
 */
function fetchOrOfflineError(request) {
  if (sw.navigator.onLine === false)
    return Promise.resolve(new Response(null, { status: 504, statusText: 'Offline' }))
  return fetch(request)
}

/**
 * Serve a cached audio response if present, otherwise stream from the network.
 * @param {Request} request
 * @param {URL} url
 * @param {Cache} cache
 * @returns {Promise<Response>}
 */
async function serveCachedOrFetch(request, url, cache) {
  const cached = await cache.match(url.href, { ignoreVary: true })
  if (cached) return serveWithRange(request, cached)
  return fetchOrOfflineError(request)
}

/**
 * Cache-first for audio: serve a downloaded copy only when the track is both
 * present in the bucket AND committed in the manifest (see webCacheManifest.ts).
 * A URL missing from the manifest (or a missing manifest, pre-migration) may
 * mean the body is truncated — never serve uncommitted bytes, stream instead.
 * @param {Request} request
 * @param {URL} url
 * @returns {Promise<Response>}
 */
async function audioStrategy(request, url) {
  /** @type {Cache} */
  let cache
  try {
    cache = await caches.open(AUDIO_CACHE)
  } catch (error) {
    // Cache Storage may be unavailable (private mode, evicted quota) — a
    // rejected respondWith kills the sound entirely, so stream instead.
    console.error('[sw] Opening the audio cache failed:', error)
    return fetchOrOfflineError(request)
  }
  const manifestEntry = await cache.match(AUDIO_MANIFEST, { ignoreVary: true })
  // Legacy fallback: no manifest yet (migration not run) — trust existing entries.
  if (!manifestEntry) return serveCachedOrFetch(request, url, cache)
  return await manifestEntry.json().then(
    (manifest) => {
      // Guard: stored JSON may be null or missing the urls array (e.g.
      // corrupted write). Treat both as "no manifest" — fall back to the
      // legacy path instead of throwing inside this handler (the .catch
      // below only covers the json() rejection).
      if (!manifest || !Array.isArray(manifest.urls))
        return serveCachedOrFetch(request, url, cache)
      var committed = manifest.urls.indexOf(url.href) !== -1
      if (!committed) return fetchOrOfflineError(request)
      return serveCachedOrFetch(request, url, cache)
    },
    // Unparseable manifest — fall back to the legacy path.
    () => serveCachedOrFetch(request, url, cache))
}

/** Upper bound for the audio cache+manifest lookup before the network takes over. */
const AUDIO_LOOKUP_TIMEOUT_MS = 3000

/**
 * Run the audio strategy under a hard timeout. A media request suspended in
 * `respondWith` (stuck `caches.open`/`match`, manifest parse, a huge range
 * slice) makes WebKit's media loader buffer forever with the duration stuck at
 * 00:00, so after the budget we resolve with a plain network passthrough
 * instead. Cached hits keep their byte-identical responses. The fallback fetch
 * starts only when the timer fires, so a hit never races a duplicate network
 * request; a strategy rejection also degrades to the passthrough.
 * @param {Request} request
 * @param {URL} url
 * @returns {Promise<Response>}
 */
function audioWithTimeout(request, url) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer
  /** @type {Promise<Response>} */
  const fallback = new Promise((resolve) => {
    timer = setTimeout(() => {
      console.warn('[sw] Audio cache lookup timed out — streaming from network')
      resolve(fetchOrOfflineError(request))
    }, AUDIO_LOOKUP_TIMEOUT_MS)
  })
  return Promise.race([audioStrategy(request, url), fallback])
    .catch(() => fetchOrOfflineError(request))
    .finally(() => clearTimeout(timer))
}

/**
 * Cache-first for navigations: serve the precached SPA shell (`/index.html`),
 * fall back to the network on the very first visit (before the SW finished
 * installing).
 * @param {Request} request
 * @returns {Promise<Response>}
 */
async function navigationStrategy(request) {
  const cache = await caches.open(PRECACHE)
  const cached = await cache.match('/index.html', { ignoreSearch: true })
  if (cached) return cached
  return fetch(request)
}

/** Cache-Control directives that forbid persisting a response. */
const UNCACHEABLE_DIRECTIVES = ['no-store', 'private']

/**
 * Whether a same-origin response may be written to the runtime precache.
 * Authenticated (`Authorization` header) and explicitly non-storable
 * (`Cache-Control: no-store` / `private`) responses are never persisted — the
 * page still receives them from the network, only the cache write is skipped.
 * @param {Request} request
 * @param {Response} response
 * @returns {boolean}
 */
function isCacheable(request, response) {
  if (request.headers.has('authorization')) return false

  const cacheControl = response.headers.get('cache-control')
  if (!cacheControl) return true

  return !cacheControl
    .toLowerCase()
    .split(',')
    .some((directive) => {
      const name = directive.split('=')[0].trim()
      return UNCACHEABLE_DIRECTIVES.indexOf(name) !== -1
    })
}

/**
 * Cache-first for same-origin static assets, with a runtime-fill safety net
 * for anything not in the manifest.
 * @param {Request} request
 * @returns {Promise<Response>}
 */
async function cacheFirst(request) {
  // Authenticated requests always go to the network: a stale or poisoned cached
  // copy must never be served in place of the per-user server response.
  if (request.headers.has('authorization')) return fetch(request)

  const cache = await caches.open(PRECACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response && response.ok && isCacheable(request, response)) {
    cache.put(request, response.clone()).catch(() => { })
  }
  return response
}

sw.addEventListener('fetch', (event) => {
  // Navigation Preload is deliberately NOT used: cache-first navigations never
  // read the network, so a preload request would only waste bandwidth.
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // In dev, leave everything to Metro and the browser: the shell so hot
  // reloads are never served stale, and media requests natively — an SW lookup
  // per range request is pure latency, and a suspended `respondWith` makes
  // WebKit buffer forever.
  if (isDev) return

  if (isAudioRequest(request, url)) {
    event.respondWith(audioWithTimeout(request, url))
    return
  }

  // Never serve the SW script from cache — the browser fetches /sw.js itself
  // to detect updates, and nginx already sends it with no-cache.
  if (url.pathname === '/sw.js') return

  if (request.mode === 'navigate' && url.origin === sw.location.origin) {
    event.respondWith(navigationStrategy(request))
    return
  }

  if (url.origin === sw.location.origin) {
    event.respondWith(cacheFirst(request))
  }
})
