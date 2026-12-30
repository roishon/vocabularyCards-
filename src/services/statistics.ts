import type { Direction, Review } from '../domain/models'

function dateKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-')
}

export function statistics(history: Review[], direction?: Direction, now = new Date()) {
  const today = new Set<string>()
  const todayKey = dateKey(now)
  const distribution = [0, 0, 0, 0, 0]
  const days = new Map<string, { sum: number; count: number }>()
  const errors = new Map<string, number>()
  let total = 0
  let sum = 0
  for (const review of history) {
    if (direction && review.direction !== direction) continue
    const { cardId, rating, reviewedAt } = review
    const day = dateKey(reviewedAt)
    if (day === todayKey) today.add(cardId)
    const daily = days.get(day) ?? { sum: 0, count: 0 }
    days.set(day, { sum: daily.sum + rating, count: daily.count + 1 })
    if (rating <= 3) errors.set(cardId, (errors.get(cardId) ?? 0) + 1)
    distribution[rating - 1]++
    total++
    sum += rating
  }
  return {
    today: today.size, average: total ? sum / total : null, distribution,
    trend: [...days.keys()].sort().map(day => {
      const daily = days.get(day)!
      return { day, average: daily.sum / daily.count }
    }),
    mistakes: [...errors].sort((a, b) => b[1] - a[1]),
  }
}
