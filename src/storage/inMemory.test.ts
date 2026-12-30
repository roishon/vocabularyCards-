import { expect, test } from 'vitest'
import type { Card, Review, Settings } from '../domain/models'
import { InMemoryRepositories } from './inMemory'

const now = new Date('2026-12-29T12:00:00Z')
const card: Card = {
  id: 'ir', wordType: 'VERB', createdAt: now, updatedAt: now,
  targetSide: { language: 'ES', word: 'ir', verbForms: ['va', 'fui', 'vaya'] },
  originSide: { language: 'DE', word: 'gehen' },
}

test('Beide Kartenseiten werden als unabhängige Kopie gespeichert und geladen', async () => {
  const { cards } = new InMemoryRepositories()
  const input = structuredClone(card)
  await cards.save(input)
  input.originSide.word = 'geändert'
  const saved = await cards.get(card.id)
  expect(saved).toEqual(card)
  saved!.targetSide.word = 'geändert'
  expect(await cards.list()).toEqual([card])
})

test('Beide Richtungen ändern ihren Lernstand unabhängig und behalten ihn beim Bearbeiten', async () => {
  const { cards, progress } = new InMemoryRepositories()
  await cards.save(card)
  const forward = await progress.get(card.id, 'TARGET_TO_ORIGIN')
  const reverse = await progress.get(card.id, 'ORIGIN_TO_TARGET')
  expect(forward).toMatchObject({ position: 1, consecutiveSuccesses: 0 })
  expect(reverse).toMatchObject({ position: 1, consecutiveSuccesses: 0 })
  await progress.save({ ...forward!, lastRating: 5, consecutiveSuccesses: 1, lastReviewedAt: now })
  expect(await progress.get(card.id, 'ORIGIN_TO_TARGET')).toEqual(reverse)
  await progress.save({ ...reverse!, lastRating: 2, lastReviewedAt: now })
  await cards.save({ ...card, originSide: { language: 'DE', word: 'fahren' } })
  expect(await progress.list('TARGET_TO_ORIGIN')).toEqual([{ ...forward, lastRating: 5, consecutiveSuccesses: 1, lastReviewedAt: now }])
  expect(await progress.list('ORIGIN_TO_TARGET')).toEqual([{ ...reverse, lastRating: 2, lastReviewedAt: now }])
})

test('Löschen entfernt nur die zugehörigen Bewertungen und schließt beide Positionslücken', async () => {
  const { cards, reviews, progress } = new InMemoryRepositories()
  await cards.save(card)
  await cards.save({ ...card, id: 'zweite' })
  const review: Review = { id: '1', cardId: card.id, direction: 'TARGET_TO_ORIGIN', rating: 4, reviewedAt: now }
  await reviews.add(review)
  await reviews.add({ ...review, id: '2', cardId: 'zweite' })
  await expect(reviews.add(review)).rejects.toThrow()
  expect((await progress.get(card.id, review.direction))?.position).toBe(2)
  await cards.remove('zweite')
  expect(await cards.get('zweite')).toBeUndefined()
  expect(await reviews.list()).toEqual([review])
  for (const direction of ['TARGET_TO_ORIGIN', 'ORIGIN_TO_TARGET'] as const) {
    expect(await progress.list(direction)).toEqual([{ cardId: card.id, direction, position: 1, consecutiveSuccesses: 0 }])
  }
})

test('Einstellungen sind je Speicherinstanz getrennt', async () => {
  const { settings } = new InMemoryRepositories()
  const value: Settings = {
    targetLanguage: 'ES', originLanguages: ['DE', 'HE'], uiLanguage: 'DE',
    theme: 'DARK', learningDirection: 'ORIGIN_TO_TARGET',
  }
  await settings.save(value)
  expect(await settings.get()).toEqual(value)
  expect(await new InMemoryRepositories().settings.get()).toBeUndefined()
})

test('Nur Repositories derselben Instanz teilen Karten und Fortschritt', async () => {
  const first = new InMemoryRepositories()
  const second = new InMemoryRepositories()
  await first.cards.save(card)

  expect(await first.progress.get(card.id, 'TARGET_TO_ORIGIN')).toBeDefined()
  expect(await second.cards.get(card.id)).toBeUndefined()
  expect(await second.progress.list('TARGET_TO_ORIGIN')).toEqual([])
})
