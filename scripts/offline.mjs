import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'

// Include the HTML, manifest and icons even when the JavaScript stays unchanged.
const assets = (await readdir('dist/assets')).map(file => './assets/' + file)
const files = ['index.html', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon.svg', 'icon-192.png', 'icon-512.png', ...assets.sort()]
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(await readFile('dist/' + path))
await writeFile('dist/sw.js', `
const files = ['./', ...${JSON.stringify(files)}]
const prefix = 'vocabulary-cards-' + self.registration.scope + '-'
const version = prefix + '${hash.digest('hex')}'
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' })))))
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
