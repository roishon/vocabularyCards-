import { readdir, writeFile } from 'node:fs/promises'

// The Vite asset names include content hashes. Each build installs its own cache.
const assets = (await readdir('dist/assets')).map(file => './assets/' + file)
await writeFile('dist/sw.js', `
const files = ['./', './index.html', ...${JSON.stringify(assets)}]
const prefix = 'vocabulary-cards-'
const version = prefix + files.join('|')
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
const urls = new Set(files.map(path => new URL(path, self.registration.scope).href))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || !urls.has(request.url)) return
  event.respondWith(caches.open(version).then(async cache => (await cache.match(request, { ignoreVary: true })) ?? fetch(request)))
})
`)
