// @vitest-environment node
import 'fake-indexeddb/auto'
import spanishGerman from '../data/spanish-german.json'
import type { SeedCard } from '../services/seed'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, describe, beforeEach, afterEach } from 'vitest'
import { IndexedDbRepositories } from './indexedDb'
import { SqliteStore } from './sqlite'
import type { TransactionalStore } from './repositories'
import { SettingsService } from '../services/SettingsService'
import { CardService } from '../services/CardService'
import { LearningService } from '../services/LearningService'
import { statistics } from '../services/statistics'
import { directions, type Card } from '../domain/models'

const now = new Date()
const card: Card = {
  id: 'ir', wordType: 'VERB', createdAt: now, updatedAt: now,
  targetSide: { language: 'ES', word: 'ir', verbForms: ['va', 'fui', 'vaya'] },
  originSide: { language: 'DE', word: 'gehen' },
}

function openSql(db: DatabaseSync) {
  return SqliteStore.open({
    async execute(sql) { db.exec(sql) },
    async run(sql, values) { db.prepare(sql).run(...values) },
    async rows<T>(sql: string, values: (string | number | null)[]) {
      return db.prepare(sql).all(...values) as T[]
    },
    async begin() { db.exec('BEGIN') },
    async commit() { db.exec('COMMIT') },
    async rollback() { db.exec('ROLLBACK') },
  })
}

describe.each(['SQLite', 'IndexedDB'])('%s', backend => {
  let store: TransactionalStore
  let close: () => void

  beforeEach(async () => {
    if (backend === 'SQLite') {
      const db = new DatabaseSync(':memory:')
      store = await openSql(db)
      close = () => db.close()
    } else {
      const db = new IndexedDbRepositories(crypto.randomUUID())
      store = db
      close = () => db.close()
    }
  })
  afterEach(() => close())

  test('Seed erst bei passender Sprachkombination, auch bei späterer Freischaltung', async () => {
    const service = new SettingsService(store, spanishGerman as SeedCard[])
    await service.saveLanguages('ES', ['HE'])
    expect(await store.cards.list()).toHaveLength(0)
    await service.saveLanguages('ES', ['DE'])
    const ids = spanishGerman.map(seed => seed.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const direction of directions) {
      expect((await store.progress.list(direction)).map(p => p.cardId)).toEqual(ids)
    }
    await service.initialize()
    expect(await store.cards.list()).toHaveLength(ids.length)
  })

  test('Seed beim Update bewahrt eigene Karten, Bewertungen, Änderungen und Löschungen', async () => {
    await new SettingsService(store).saveLanguages('ES', ['DE'])
    await store.cards.save({ ...card, id: 'my-card', targetSide: { language: 'ES', word: 'IR' } })
    await new LearningService(store).rate('my-card', directions[0], 4)
    const service = new SettingsService(store, spanishGerman as SeedCard[])
    await service.initialize()
    expect(await store.cards.list()).toHaveLength(spanishGerman.length)
    expect(await store.cards.get('es-de-ir-gehen')).toBeUndefined()
    expect((await store.cards.get('my-card'))?.targetSide.word).toBe('IR')
    expect(await store.progress.get('my-card', directions[0])).toMatchObject({ lastRating: 4, consecutiveSuccesses: 1 })
    expect(await store.reviews.list()).toHaveLength(1)

    const mesa = (await store.cards.get('es-de-mesa-tisch'))!
    await store.cards.save({ ...mesa, originSide: { language: 'DE', word: 'Esstisch' } })
    await store.cards.remove('es-de-comer-essen')
    const before = await store.progress.list(directions[0])
    await service.initialize()
    expect((await store.cards.get(mesa.id))?.originSide.word).toBe('Esstisch')
    expect(await store.cards.get('es-de-comer-essen')).toBeUndefined()
    expect(await store.progress.list(directions[0])).toEqual(before)
  })

  test.each(['original', 'edited', 'deleted'])('Synonymkarte beim Seed-Update (%s)', async state => {
    const id = 'es-de-aleatorio-casualmente'
    const seeds = spanishGerman as SeedCard[]
    const initial = seeds.slice(0, 37).map(seed => seed.id === id
      ? { ...seed, targetSide: { ...seed.targetSide, word: 'aleatorio / casualmente' } }
      : seed)
    await new SettingsService(store, initial).saveLanguages('ES', ['DE'])
    const original = (await store.cards.get(id))!
    if (state === 'edited') {
      await store.cards.save({ ...original, targetSide: { language: 'ES', word: 'mi variante' } })
    }
    if (state === 'deleted') await store.cards.remove(id)

    const service = new SettingsService(store, seeds)
    await service.initialize()
    await service.initialize()
    expect(await store.cards.list()).toHaveLength(seeds.length - (state === 'deleted' ? 1 : 0))
    const updated = await store.cards.get(id)
    if (state === 'deleted') expect(updated).toBeUndefined()
    else expect(updated?.targetSide.word).toBe(state === 'edited' ? 'mi variante' : 'aleatorio / casualmente / al azar')
  })

  test('Synonyme behalten Bewertungen und den letzten Lernstand je Richtung', async () => {
    const initial: SeedCard[] = [
      { id: 'es-de-mesero', wordType: 'NOUN', targetSide: { language: 'ES', word: 'mesero', article: 'el' },
        originSide: { language: 'DE', word: 'Kellner (Lateinamerika)', article: 'der' } },
      { id: 'es-de-camarero', wordType: 'NOUN', targetSide: { language: 'ES', word: 'camarero', article: 'el' },
        originSide: { language: 'DE', word: 'Kellner (Spanien)', article: 'der' } },
    ]
    await new SettingsService(store, initial).saveLanguages('ES', ['DE'])
    const learning = new LearningService(store)
    await learning.rate(initial[0].id, directions[0], 5)
    await learning.rate(initial[1].id, directions[0], 2)
    await learning.rate(initial[0].id, directions[1], 4)
    // Simulate simultaneous ratings in one direction, one rating in the other.
    const first = (await store.progress.get(initial[0].id, directions[0]))!
    const second = (await store.progress.get(initial[1].id, directions[0]))!
    await store.progress.save({ ...first, lastReviewedAt: second.lastReviewedAt })
    const group = spanishGerman.find(c => c.id === 'es-de-mesero-camarero') as SeedCard
    const service = new SettingsService(store, [group])
    await service.initialize()
    await service.initialize()
    const cards = await store.cards.list()
    expect(cards.map(c => c.targetSide.word)).toEqual(['mesero / camarero'])
    const reviews = await store.reviews.list()
    expect(reviews.map(r => r.rating).sort()).toEqual([2, 4, 5])
    expect(reviews.every(r => r.cardId === cards[0].id)).toBe(true)
    for (const [i, direction] of directions.entries()) {
      expect(await store.progress.list(direction)).toMatchObject([
        { cardId: cards[0].id, position: 1, lastRating: [2, 4][i], consecutiveSuccesses: i },
      ])
    }
  })

  test.each(['deleted', 'edited'])('Synonymimport schützt eigene Änderungen (%s)', async state => {
    const original: SeedCard = {
      id: 'es-de-plegar', wordType: 'VERB',
      targetSide: { language: 'ES', word: 'plegar', verbForms: ['pliega', 'plegó', 'pliegue'] },
      originSide: { language: 'DE', word: 'falten / zusammenklappen' },
    }
    await new SettingsService(store, [original]).saveLanguages('ES', ['DE'])
    const saved = (await store.cards.get(original.id))!
    if (state === 'deleted') await store.cards.remove(original.id)
    else await store.cards.save({ ...saved, originSide: { language: 'DE', word: 'eigene Übersetzung' } })
    const group = spanishGerman.find(c => c.id === 'es-de-doblar-plegar') as SeedCard
    const service = new SettingsService(store, [group])
    await service.initialize()
    await service.initialize()
    expect((await store.cards.get(original.id))?.originSide.word)
      .toBe(state === 'deleted' ? undefined : 'eigene Übersetzung')
    expect((await store.cards.get(group.id))?.targetSide).toEqual({
      language: 'ES', word: 'doblar', verbForms: ['dobla', 'dobló', 'doble'],
    })
  })

  test('Nur neue Seed-IDs ergänzen den Stapel', async () => {
    const seeds = spanishGerman as SeedCard[]
    const initial = seeds.slice(0, 8)
    await new SettingsService(store, initial).saveLanguages('ES', ['DE'])
    await new SettingsService(store, seeds).initialize()
    expect(await store.cards.list()).toHaveLength(seeds.length)
    const expected = [...seeds.slice(initial.length), ...initial]
    for (const direction of directions) {
      const progress = await store.progress.list(direction)
      expect(progress.map(p => p.cardId)).toEqual(expected.map(seed => seed.id))
      expect(progress.map(p => p.position)).toEqual(seeds.map((_, index) => index + 1))
    }
  })

  test('AK-03: 100 Karten, getrennte Positionen, Richtung und Einstellungen', async () => {
    const settings = new SettingsService(store)
    await settings.saveLanguages('ES', ['DE', 'HE'])
    await store.transaction(async repos => {
      for (let i = 0; i < 99; i++) await repos.cards.save({ ...card, id: String(i) })
      await repos.cards.save(card)
    })
    expect(await store.cards.get(card.id)).toEqual(card)
    const service = new LearningService(store)
    expect((await service.rate(card.id, directions[0], 1))?.id).toBe('98')
    expect((await store.progress.get(card.id, directions[0]))?.position).toBe(3)
    expect((await store.progress.get(card.id, directions[1]))?.position).toBe(1)
    await service.switchDirection(directions[1])
    expect(await settings.load()).toMatchObject({ originLanguages: ['DE','HE'], learningDirection: directions[1] })
  }, 20000)

  test('AK-05: Bearbeiten bewahrt Bewertungen, Löschen korrigiert die Historie', async () => {
    const yesterday = new Date(now.getTime() - 86400000)
    for (const id of ['a','b']) {
      await store.cards.save({ ...card, id })
      await store.reviews.add({ id, cardId: id, direction: directions[0], reviewedAt: yesterday, rating: id === 'a' ? 1 : 5 })
    }
    await store.cards.save({ ...card, id: 'a', originSide: { language: 'DE', word: 'fahren' } })
    expect((await store.progress.get('a', directions[0]))?.position).toBe(2)
    expect(statistics(await store.reviews.list()).trend[0].average).toBe(3)
    await store.cards.remove('a')
    expect(statistics(await store.reviews.list()).trend[0].average).toBe(5)
    for (const dir of directions) expect(await store.progress.get('a', dir)).toBeUndefined()
  })

  test('Abbruch verwirft Bewertung, Änderungen und Löschung', async () => {
    await store.cards.save(card)
    await expect(store.transaction(async repos => {
      await repos.reviews.add({ id: 'test', cardId: card.id, rating: 4, reviewedAt: now, direction: directions[0] })
      await repos.cards.save({ ...card, id: 'another' })
      await repos.cards.remove(card.id)
      throw new Error('rollback')
    })).rejects.toThrow('rollback')
    expect(await store.cards.list()).toEqual([card])
    expect(await store.reviews.list()).toEqual([])
    expect((await store.progress.get(card.id, directions[0]))?.position).toBe(1)
  })

  test('AK-19: Direktsprung hält beide Stapel konsistent und erlaubt die nächste Bewertung', async () => {
    const learning = new LearningService(store)
    for (const id of ['a', 'b', 'c', 'd']) await store.cards.save({ ...card, id })
    const reverse = await store.progress.list(directions[1])
    await learning.rate('d', directions[0], 4)
    const previous = await store.progress.get('d', directions[0])
    expect((await learning.jumpTo('d', directions[0])).id).toBe('d')
    await learning.jumpTo('d', directions[0])
    expect(await store.progress.get('d', directions[0])).toEqual({ ...previous, position: 1 })
    expect((await store.progress.list(directions[0])).map(p => [p.cardId, p.position]))
      .toEqual([['d', 1], ['c', 2], ['b', 3], ['a', 4]])
    expect(await learning.history()).toHaveLength(1)
    expect((await learning.rate('d', directions[0], 1))?.id).toBe('c')
    expect(await store.progress.list(directions[1])).toEqual(reverse)
  })

  test('AK-10–12: Formen sind unabhängig und auf drei begrenzt', async () => {
    const service = new CardService(store.cards, store.progress)
    const settings = await new SettingsService(store).saveLanguages('ES', ['DE'])
    const input = {
      word: 'ir', article: '', translation: 'gehen', translationArticle: '', origin: 'DE', wordType: 'VERB',
      originForms: ['geht', '', 'ging'],
    } as const
    const saved = await service.create(settings, { ...input, originForms: [...input.originForms] })
    const reopened = await store.cards.get(saved.id)
    expect(reopened?.originSide.verbForms).toEqual(['geht', 'ging'])
    expect(reopened?.targetSide.verbForms).toBeUndefined()
    await expect(service.create(settings, { ...input, originForms: ['1','2','3','4'] })).rejects.toThrow()
    expect(await service.duplicates('IR')).toEqual([saved])
    expect(service.matches(saved, 'GING')).toBe(true)
  })
})

test('SQLite: Einstellungen, Formen und Bewertungen überstehen das Schließen der Datei', async () => {
  using directory = mkdtempDisposableSync(join(tmpdir(), 'vocabulary-test-'))
  const path = join(directory.path, 'cards.sqlite')
  const writer = new DatabaseSync(path)
  try {
    const store = await openSql(writer)
    await new SettingsService(store).saveLanguages('ES', ['DE', 'HE'])
    await store.cards.save(card)
    await new LearningService(store).rate(card.id, directions[1], 5)
  } finally {
    writer.close()
  }

  const reader = new DatabaseSync(path)
  try {
    const store = await openSql(reader)
    expect(await store.cards.get(card.id)).toEqual(card)
    expect((await store.settings.get())?.originLanguages).toEqual(['DE','HE'])
    expect((await store.progress.get(card.id, directions[1]))?.consecutiveSuccesses).toBe(1)
    expect(await store.reviews.list()).toHaveLength(1)
    await store.cards.remove(card.id)
    expect(await store.reviews.list()).toEqual([])
  } finally {
    reader.close()
  }
})
