import type { CardProgress, Direction, Rating } from '../domain/models'
import type { TransactionalStore } from '../storage/repositories'

export const ratings = [1, 2, 3, 4, 5] as const

export function nextProgress(current: CardProgress, count: number, rating: Rating, now: Date): CardProgress {
  const distances = [2, count / 5, count / 2, count * 4 / 5, count - 1]
  const regular = Math.max(2, Math.floor(distances[rating - 1]))
  const streak = current.consecutiveSuccesses
  // The third success still uses the short distance. Graduation is permanent.
  const distance = Math.min(count - 1, regular, streak < 3 ? 10 : Infinity)
  const increment = [1, 2, 3, 3] as const
  return {
    ...current, position: distance + 1, lastRating: rating, lastReviewedAt: now,
    consecutiveSuccesses: streak === 3 || rating >= 4 ? increment[streak] : 0,
  }
}

export class LearningService {
  constructor(private readonly store: TransactionalStore) {}

  async switchDirection(direction: Direction) {
    return this.store.transaction(async ({ settings }) => {
      const current = await settings.get()
      if (!current) throw new Error('Missing settings')
      const updated = { ...current, learningDirection: direction }
      await settings.save(updated)
      return updated
    })
  }

  async jumpTo(cardId: string, direction: Direction) {
    return this.store.transaction(async ({ cards, progress }) => {
      const card = await cards.get(cardId)
      const entry = await progress.get(cardId, direction)
      if (!card || !entry) throw new Error('Missing card or learning progress')
      if (entry.position > 1) {
        await progress.shiftRange(direction, 1, entry.position - 1, 1)
        await progress.save({ ...entry, position: 1 })
      }
      return card
    })
  }

  async rate(cardId: string, direction: Direction, rating: Rating) {
    return this.store.transaction(async ({ progress, reviews, cards }) => {
      const queue = await progress.list(direction)
      if (queue[0]?.cardId !== cardId) throw new Error('Card is no longer first')
      const reviewedAt = new Date()
      const next = nextProgress(queue[0], queue.length, rating, reviewedAt)
      await reviews.add({ id: crypto.randomUUID(), cardId, direction, rating, reviewedAt })
      await progress.shiftRange(direction, 2, next.position, -1)
      await progress.save(next)
      return cards.get(queue[1]?.cardId ?? cardId)
    })
  }

  history() { return this.store.reviews.list() }
}
