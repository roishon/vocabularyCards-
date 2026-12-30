import { expect, test } from 'vitest'
import type { CardProgress, Rating, Review } from '../domain/models'
import { nextProgress, ratings } from './LearningService'
import { statistics } from './statistics'

const now = new Date(2026, 11, 30, 12)
const initial: CardProgress = { cardId: '1', direction: 'TARGET_TO_ORIGIN', position: 1, consecutiveSuccesses: 0 }

test.each([
  [1, [1, 1, 1, 1, 1]], [2, [2, 2, 2, 2, 2]], [5, [3, 3, 3, 5, 5]], [100, [3, 21, 51, 81, 100]],
] as const)('AK-13: Positionen bei %i Karten', (count, positions) => {
  expect(ratings.map(r => nextProgress({ ...initial, consecutiveSuccesses: 3 }, count, r, now).position)).toEqual(positions)
})

test('AK-14: Der dritte Erfolg bleibt begrenzt, danach ist der Abschluss dauerhaft', () => {
  let current = initial
  const sequence: Rating[] = [5, 4, 2, 5, 5, 4, 5, 1, 5]
  expect(nextProgress(initial, 100, 5, now).position).toBe(11)
  expect(sequence.map(r => {
    current = nextProgress(current, 100, r, now)
    return current.position
  })).toEqual([11, 11, 11, 11, 11, 11, 100, 3, 100])
})

function review(cardId: string, rating: Rating, direction = initial.direction): Review {
  return { id: crypto.randomUUID(), cardId, rating, reviewedAt: now, direction }
}

test('AK-07, AK-15, AK-16: Tagesanzahl, Durchschnitt, Verteilung und Fehler', () => {
  expect(statistics([review('1', 1), review('2', 5)], undefined, now)).toMatchObject({
    average: 3, today: 2, distribution: [1, 0, 0, 0, 1],
  })
  const history = ratings.map(r => review('1', r))
  history.push(...[2, 2, 2, 3, 3].map(id => review(String(id), 5)))
  expect(statistics(history, undefined, now)).toMatchObject({
    today: 3, distribution: [1, 1, 1, 1, 6], mistakes: [['1', 3]],
  })
})

test('AK-17: Beide Richtungen und lokales Tagesdatum getrennt auswerten', () => {
  const history = [review('1', 2), review('1', 4, 'ORIGIN_TO_TARGET')]
  expect(statistics(history, undefined, now)).toMatchObject({ today: 1, average: 3 })
  expect(statistics(history, 'TARGET_TO_ORIGIN', now).average).toBe(2)
  expect(statistics(history, 'ORIGIN_TO_TARGET', now).average).toBe(4)
  expect(statistics(history, undefined, new Date(2026, 11, 31))).toMatchObject({
    today: 0, trend: [{ day: '2026-12-30', average: 3 }],
  })
})
