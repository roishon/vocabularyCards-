import { directions, wordTypes, type Card, type CardProgress, type CardSide, type Review, type Settings } from '../domain/models'
import { languageCodes } from '../i18n'
import type { TransactionalStore } from '../storage/repositories'

export interface Backup {
  format: 'vocabulary-cards'
  version: 1
  savedAt: Date
  settings: Settings
  cards: Card[]
  progress: CardProgress[]
  reviews: Review[]
  seedIds: string[]
}

export interface BackupStore extends TransactionalStore {
  replaceAll(backup: Backup): Promise<void>
}

export function exportBackup(store: TransactionalStore) {
  return store.transaction(async ({ settings, cards, progress, reviews }) => {
    const current = await settings.get()
    if (!current) throw new Error('Missing settings')
    const backup: Backup = {
      format: 'vocabulary-cards', version: 1, savedAt: new Date(), settings: current,
      cards: await cards.list(), seedIds: await cards.processedSeedIds(),
      progress: [...await progress.list(directions[0]), ...await progress.list(directions[1])],
      reviews: await reviews.list(),
    }
    return JSON.stringify(backup)
  })
}

function check(condition: unknown): asserts condition {
  if (!condition) throw new Error('Invalid vocabulary backup')
}

function text(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0
}

function unique(ids: string[]) {
  check(ids.every(text) && new Set(ids).size === ids.length)
}

function validateSide(side: CardSide, verb: boolean) {
  check(text(side.word) && (side.article === undefined || text(side.article)))
  if (side.verbForms !== undefined) {
    check(verb && Array.isArray(side.verbForms) && side.verbForms.length <= 3 && side.verbForms.every(text))
  }
}

function rating(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= 5
}

// Validate the whole snapshot before starting the destructive transaction.
export function parseBackup(json: string): Backup {
  const data: Backup = JSON.parse(json, (key, value) => {
    if (!['savedAt', 'createdAt', 'updatedAt', 'lastReviewedAt', 'reviewedAt'].includes(key)) return value
    check(typeof value === 'string')
    const date = new Date(value)
    check(date.toISOString() === value)
    return date
  })
  check(data.format === 'vocabulary-cards' && data.version === 1 && data.savedAt instanceof Date)
  const { settings, cards, progress, reviews, seedIds } = data
  check(languageCodes.includes(settings.targetLanguage) && languageCodes.includes(settings.uiLanguage))
  check(settings.theme === 'LIGHT' || settings.theme === 'DARK')
  check(directions.includes(settings.learningDirection) && Array.isArray(settings.originLanguages))
  unique(settings.originLanguages)
  check(settings.originLanguages.every(code => languageCodes.includes(code) && code !== settings.targetLanguage))

  check([cards, seedIds, progress, reviews].every(Array.isArray))
  unique(seedIds)
  unique(cards.map(card => card.id))
  for (const card of cards) {
    check(card.createdAt instanceof Date && card.updatedAt instanceof Date)
    check(card.wordType === undefined || wordTypes.includes(card.wordType))
    check(card.targetSide.language === settings.targetLanguage && settings.originLanguages.includes(card.originSide.language))
    validateSide(card.targetSide, card.wordType === 'VERB')
    validateSide(card.originSide, card.wordType === 'VERB')
  }

  const ids = new Set(cards.map(card => card.id))
  check(progress.length === cards.length * directions.length)
  for (const direction of directions) {
    const queue = progress.filter(entry => entry.direction === direction)
    check(queue.length === cards.length)
    unique(queue.map(entry => entry.cardId))
    const positions = new Set<number>()
    for (const entry of queue) {
      check(ids.has(entry.cardId) && Number.isInteger(entry.position) && entry.position >= 1 && entry.position <= cards.length)
      check(!positions.has(entry.position))
      positions.add(entry.position)
      check([0, 1, 2, 3].includes(entry.consecutiveSuccesses))
      check(entry.lastRating === undefined ? entry.lastReviewedAt === undefined
        : rating(entry.lastRating) && entry.lastReviewedAt instanceof Date)
    }
  }
  unique(reviews.map(review => review.id))
  for (const review of reviews) {
    check(ids.has(review.cardId) && directions.includes(review.direction))
    check(rating(review.rating) && review.reviewedAt instanceof Date)
  }
  return data
}
