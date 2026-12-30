// @vitest-environment node
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { SettingsService } from '../services/SettingsService'
import { CardService } from '../services/CardService'
import { afterEach, beforeEach, expect, test } from 'vitest'
import type { Card, Review, Settings } from '../domain/models'
import { IndexedDbRepositories } from './indexedDb'

const now = new Date('2026-12-30T10:00:00Z')
const card: Card = {
  id: 'ir', wordType: 'VERB', createdAt: now, updatedAt: now,
  targetSide: { language: 'ES', word: 'ir', verbForms: ['va', 'fui', 'vaya'] },
  originSide: { language: 'DE', word: 'gehen' },
}
const settings: Settings = {
  targetLanguage: 'ES', originLanguages: ['DE', 'HE'], uiLanguage: 'DE',
  theme: 'DARK', learningDirection: 'ORIGIN_TO_TARGET',
}
const review: Review = {
  id: 'attempt', cardId: card.id, direction: 'TARGET_TO_ORIGIN', rating: 5, reviewedAt: now,
}

const name = 'vocabulary-test'
let store: IndexedDbRepositories

beforeEach(() => {
  store = new IndexedDbRepositories(name)
})

afterEach(async () => {
  store.close()
  await Dexie.delete(name)
})

test('Karten, Einstellungen, Lernstand und Historie überstehen das erneute Öffnen', async () => {
  await store.transaction(async ({ cards, settings: preferences, reviews, progress }) => {
    await cards.save(card)
    await preferences.save(settings)
    await reviews.add(review)
    await progress.save({
      cardId: card.id, direction: review.direction, position: 1,
      consecutiveSuccesses: 1, lastRating: 5, lastReviewedAt: now,
    })
  })
  store.close()
  store = new IndexedDbRepositories(name)
  expect(await store.cards.get(card.id)).toEqual(card)
  expect(await store.settings.get()).toEqual(settings)
  expect(await store.reviews.list()).toEqual([review])
  expect(await store.progress.get(card.id, review.direction)).toMatchObject({ lastReviewedAt: now, lastRating: 5 })
  expect(await store.progress.get(card.id, 'ORIGIN_TO_TARGET')).toMatchObject({ consecutiveSuccesses: 0 })
})

test('Abbruch setzt alle Änderungen einschließlich Positionsverschiebungen zurück', async () => {
  await store.cards.save(card)
  await store.settings.save(settings)
  await expect(store.transaction(async repos => {
    await repos.cards.save({ ...card, id: 'second' })
    await repos.reviews.add(review)
    await repos.settings.save({ ...settings, theme: 'LIGHT' })
    throw new Error('Abbruch')
  })).rejects.toThrow('Abbruch')

  expect(await store.cards.list()).toEqual([card])
  expect(await store.reviews.list()).toEqual([])
  expect(await store.settings.get()).toEqual(settings)
  expect(await store.progress.list(review.direction)).toEqual([
    { cardId: card.id, direction: review.direction, position: 1, consecutiveSuccesses: 0 },
  ])
})

test('Bearbeiten erhält die Reihenfolge, Löschen schließt Lücken und entfernt nur eigene Bewertungen', async () => {
  await store.cards.save(card)
  await store.cards.save({ ...card, id: 'second' })
  await store.reviews.add(review)
  await store.reviews.add({ ...review, id: 'other', cardId: 'second' })
  await store.cards.save({ ...card, originSide: { language: 'DE', word: 'fahren' } })
  expect((await store.progress.list(review.direction)).map(p => p.cardId)).toEqual(['second', card.id])
  expect((await store.cards.get(card.id))?.originSide.word).toBe('fahren')
  await store.cards.remove('second')
  expect(await store.reviews.list()).toEqual([review])
  expect(await store.cards.get('second')).toBeUndefined()
  for (const direction of ['TARGET_TO_ORIGIN', 'ORIGIN_TO_TARGET'] as const) {
    expect(await store.progress.list(direction)).toEqual([
      { cardId: card.id, direction, position: 1, consecutiveSuccesses: 0 },
    ])
  }
})

test('Fehlende Karten und doppelte Bewertungs-IDs werden abgewiesen', async () => {
  await expect(store.reviews.add(review)).rejects.toThrow('Unbekannte Karte')
  await store.cards.save(card)
  await store.reviews.add(review)
  await expect(store.reviews.add(review)).rejects.toMatchObject({ name: 'ConstraintError' })
  expect(await store.reviews.list()).toEqual([review])
})

test('Zwei Verbindungen können die feste Zielsprache nicht überschreiben', async () => {
  const second = new IndexedDbRepositories(name)
  try {
    const firstTab = new SettingsService(store)
    const secondTab = new SettingsService(second)
    await firstTab.saveLanguages('ES', ['DE'])
    await expect(secondTab.saveLanguages('EN', ['HE'])).rejects.toThrow('Zielsprache')
    await secondTab.saveLanguages('ES', ['HE', 'DE', 'ES'])
    expect(await firstTab.load()).toMatchObject({ targetLanguage: 'ES', originLanguages: ['DE', 'HE'] })
  } finally {
    second.close()
  }
})

test('Beide Stapel beginnen nach dem Neustart mit der zuletzt erstellten Karte', async () => {
  const service = new CardService(store.cards, store.progress)
  const first = await service.create(settings, {
    word: 'espejo', article: 'el', translation: 'Spiegel', translationArticle: 'der', origin: 'DE', wordType: 'NOUN',
  })
  const second = await service.create(settings, {
    word: 'mesa', article: '', translation: 'שולחן', translationArticle: '', origin: 'HE',
  })
  store.close()
  store = new IndexedDbRepositories(name)
  const reopened = new CardService(store.cards, store.progress)
  expect(await store.cards.get(first.id)).toEqual(first)
  expect(await reopened.first('TARGET_TO_ORIGIN')).toEqual(second)
  expect(await reopened.first('ORIGIN_TO_TARGET')).toEqual(second)
  expect(second.wordType).toBeUndefined()
  expect((await store.cards.list())).toHaveLength(2)
})
