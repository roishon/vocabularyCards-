import type { Card, Settings } from '../domain/models'
import type { CardRepository } from '../storage/repositories'

export type SeedCard = Omit<Card, 'createdAt' | 'updatedAt'>

function key(card: SeedCard) {
  const { targetSide, originSide } = card
  return JSON.stringify([targetSide.language, targetSide.word, originSide.language, originSide.word]
    .map(value => value.normalize().trim().toLowerCase()))
}

// Run inside the same transaction as the import ledger and both learning queues.
export async function importSeeds(cards: CardRepository, settings: Settings, seeds: readonly SeedCard[]) {
  const relevant = seeds.filter(card =>
    card.targetSide.language === settings.targetLanguage &&
    settings.originLanguages.includes(card.originSide.language))
  if (!relevant.length) return

  const processed = new Set(await cards.processedSeedIds())
  const pending = relevant.filter(card => !processed.has(card.id))
  if (!pending.length) return

  const existing = await cards.list()
  const ids = new Set(existing.map(card => card.id))
  const pairs = new Set(existing.map(key))
  const now = new Date()
  // The original 37-card deck already contains this pair. Extend it in place
  // only if the learner has kept the original card unchanged.
  const synonyms = relevant.find(seed => seed.id === 'es-de-aleatorio-casualmente')
  if (synonyms && processed.has(synonyms.id) && !pairs.has(key(synonyms))) {
    const original = existing.find(card => card.id === synonyms.id)
    if (original?.targetSide.word === 'aleatorio / casualmente' &&
        original.originSide.word === synonyms.originSide.word &&
        original.createdAt.getTime() === original.updatedAt.getTime()) {
      original.targetSide.word = synonyms.targetSide.word
      await cards.save({ ...original, updatedAt: now })
      pairs.add(key(original))
    }
  }

  const additions: Card[] = []
  for (const seed of pending) {
    if (!ids.has(seed.id) && !pairs.has(key(seed))) {
      additions.push({ ...seed, createdAt: now, updatedAt: now } as Card)
      ids.add(seed.id)
      pairs.add(key(seed))
    }
  }
  await cards.insertSeeds(additions, pending.map(card => card.id))
}
