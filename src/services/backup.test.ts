// @vitest-environment node
import 'fake-indexeddb/auto'
import { afterEach, expect, test } from 'vitest'
import { IndexedDbRepositories } from '../storage/indexedDb'
import { SettingsService } from './SettingsService'
import { LearningService } from './LearningService'
import { exportBackup, parseBackup } from './backup'
import type { SeedCard } from './seed'

const stores: IndexedDbRepositories[] = []
function database() {
  const store = new IndexedDbRepositories(crypto.randomUUID())
  stores.push(store)
  return store
}
afterEach(() => {
  for (const store of stores.splice(0)) store.close()
})

const seeds: SeedCard[] = ['ir', 'ver', 'leer'].map(word => ({
  id: word, wordType: 'VERB', targetSide: { language: 'ES', word },
  originSide: { language: 'DE', word: 'Übersetzung' },
}))

async function example() {
  const store = database()
  await new SettingsService(store, seeds).saveLanguages('ES', ['DE', 'HE'], { uiLanguage: 'HE', theme: 'DARK' })
  await store.cards.remove('ver')
  const learning = new LearningService(store)
  await learning.rate('ir', 'TARGET_TO_ORIGIN', 5)
  await learning.switchDirection('ORIGIN_TO_TARGET')
  return store
}

test('Browserwechsel erhält Einstellungen, gelöschte Seed-IDs, Zeitstempel und beide Lernrichtungen', async () => {
  const source = await example()
  const target = database()
  await new SettingsService(target).saveLanguages('DE', ['EN'])
  const snapshot = parseBackup(await exportBackup(source))
  await target.replaceAll(snapshot)
  await new SettingsService(target, seeds).initialize()
  expect(await target.cards.get('ver')).toBeUndefined()
  expect(await target.settings.get()).toEqual(await source.settings.get())
  expect(await target.cards.list()).toEqual(await source.cards.list())
  expect(await target.reviews.list()).toEqual(await source.reviews.list())
  expect((await target.reviews.list())[0].reviewedAt).toBeInstanceOf(Date)
  for (const direction of ['TARGET_TO_ORIGIN', 'ORIGIN_TO_TARGET'] as const) {
    expect(await target.progress.list(direction)).toEqual(await source.progress.list(direction))
  }
})

test('Unbekannte Formate und beschädigte Daten werden vor dem Import abgewiesen', async () => {
  const json = await exportBackup(await example())
  const corruptions: Array<(b: ReturnType<typeof parseBackup>) => void> = [
    (b: ReturnType<typeof parseBackup>) => { b.progress[0].position = 2 },
    b => { b.progress.pop() },
    b => { b.reviews[0].cardId = 'unknown' },
    b => { b.cards[0].targetSide.word = ' ' },
    b => { b.cards[0].originSide.language = 'EN' },
    b => { b.seedIds.push(b.seedIds[0]) },
  ]
  for (const mutate of corruptions) {
    const data = parseBackup(json)
    mutate(data)
    expect(() => parseBackup(JSON.stringify(data))).toThrow()
  }
  expect(() => parseBackup(json.replace('"version":1', '"version":99'))).toThrow()
  expect(() => parseBackup(json.replace(/"reviewedAt":"[^"]+"/, '"reviewedAt":"?"'))).toThrow()
})

test('Fehler beim Schreiben setzt auch das Leeren aller Tabellen zurück', async () => {
  const store = await example()
  const snapshot = parseBackup(await exportBackup(store))
  const broken = structuredClone(snapshot)
  broken.reviews.push(broken.reviews[0])
  await expect(store.replaceAll(broken)).rejects.toThrow()
  expect(parseBackup(await exportBackup(store))).toEqual({ ...snapshot, savedAt: expect.any(Date) })
})
