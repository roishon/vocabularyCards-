import migrations from '../data/seed-merges.json'
import { directions, type Card, type CardProgress, type CardSide } from '../domain/models'
import type { Repositories } from '../storage/repositories'
import type { SeedCard } from './seed'

// Each new group has a fresh import ID. Only these explicitly listed, unedited
// seed cards may be combined. Never merge by matching a learner's translation.
const previous: Record<string, Record<string, string[]>> = migrations

function omitVariants(seed: SeedCard, excluded: Set<number>): SeedCard | undefined {
  if (!excluded.size) return seed
  const filter = (value: string) => value.split(' / ').filter((_, i) => !excluded.has(i)).join(' / ')
  const targetSide = { ...seed.targetSide, word: filter(seed.targetSide.word) }
  if (!targetSide.word) return
  if (targetSide.verbForms) targetSide.verbForms = targetSide.verbForms.map(filter) as CardSide['verbForms']
  return { ...seed, targetSide }
}

export function planMerge(seed: SeedCard, processed: Set<string>, existing: Map<string, Card>) {
  const sources: Card[] = []
  const excluded = new Set<number>()
  const variants = seed.targetSide.word.split(' / ')
  for (const [id, [word, translation]] of Object.entries(previous[seed.id] ?? {})) {
    if (!processed.has(id)) continue
    const card = existing.get(id)
    if (card && card.createdAt.getTime() === card.updatedAt.getTime() &&
        card.targetSide.word === word && card.originSide.word === translation) {
      sources.push(card)
    } else {
      // Preserve deleted or customized words, including nouns with a different article.
      const index = variants.findIndex(value => value === word || value.replace(/^(el|la|los|las) /, '') === word)
      if (index >= 0) excluded.add(index)
    }
  }
  return { seed: omitVariants(seed, excluded), sources }
}

function latestProgress(a: CardProgress, b: CardProgress) {
  const difference = (a.lastReviewedAt?.getTime() ?? 0) - (b.lastReviewedAt?.getTime() ?? 0)
  if (difference) return difference > 0 ? a : b
  // At equal timestamps, prioritize the answer that needs more practice.
  return (a.lastRating ?? 6) <= (b.lastRating ?? 6) ? a : b
}

export async function mergeSeeds({ cards, progress, reviews }: Repositories, seed: SeedCard, sources: Card[]) {
  // Retain one card's identity and queue slots. Copy the most recent learning
  // state per direction before removing the redundant cards and their slots.
  const [kept, ...others] = sources
  await cards.save({ ...seed, id: kept.id, createdAt: kept.createdAt, updatedAt: new Date() } as Card)
  if (!others.length) return
  for (const direction of directions) {
    const queue = await progress.list(direction)
    const current = queue.find(entry => entry.cardId === kept.id)!
    const latest = queue.filter(entry => sources.some(card => card.id === entry.cardId))
      .reduce(latestProgress)
    if (latest !== current) await progress.save({ ...latest, cardId: kept.id, position: current.position })
  }
  for (const other of others) {
    await reviews.move(other.id, kept.id)
    await cards.remove(other.id)
  }
}
