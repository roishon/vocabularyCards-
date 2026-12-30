import { directions, type Card, type CardProgress, type Review, type Settings } from '../domain/models'
import type { Repositories } from './repositories'

// Each test gets an isolated store. Copies prevent changes outside save() from leaking in.
export function createInMemoryRepositories(): Repositories {
  const cards = new Map<string, Card>()
  const progress: CardProgress[] = []
  const reviews = new Map<string, Review>()
  let settings: Settings | undefined

  return {
    cards: {
      async get(id) { return structuredClone(cards.get(id)) },
      async list() { return structuredClone([...cards.values()]) },
      async save(card) {
        const copy = structuredClone(card)
        if (!cards.has(card.id)) {
          for (const entry of progress) entry.position++
          for (const direction of directions) {
            progress.push({ cardId: card.id, direction, position: 1, consecutiveSuccesses: 0 })
          }
        }
        cards.set(card.id, copy)
      },
      async remove(id) {
        if (!cards.delete(id)) return
        for (const direction of directions) {
          const index = progress.findIndex(p => p.cardId === id && p.direction === direction)
          const [removed] = progress.splice(index, 1)
          for (const entry of progress) {
            if (entry.direction === direction && entry.position > removed.position) entry.position--
          }
        }
        for (const review of reviews.values()) {
          if (review.cardId === id) reviews.delete(review.id)
        }
      },
    },
    progress: {
      async get(cardId, direction) {
        return structuredClone(progress.find(p => p.cardId === cardId && p.direction === direction))
      },
      async list(direction) {
        return structuredClone(progress.filter(p => p.direction === direction)
          .sort((a, b) => a.position - b.position))
      },
      async save(entry) {
        const index = progress.findIndex(p => p.cardId === entry.cardId && p.direction === entry.direction)
        if (index < 0) throw new Error('Unbekannter Fortschrittseintrag')
        if (!Number.isInteger(entry.position) || entry.position < 1) throw new Error('Ungültige Position')
        progress[index] = structuredClone(entry)
      },
    },
    reviews: {
      async add(review) {
        if (!cards.has(review.cardId)) throw new Error('Unbekannte Karte')
        if (reviews.has(review.id)) throw new Error('Bewertung existiert bereits')
        reviews.set(review.id, structuredClone(review))
      },
      async list() { return structuredClone([...reviews.values()]) },
    },
    settings: {
      async get() { return structuredClone(settings) },
      async save(value) { settings = structuredClone(value) },
    },
  }
}
