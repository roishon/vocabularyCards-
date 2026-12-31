import type { Backup, BackupStore } from '../services/backup'
import Dexie, { type Table } from 'dexie'
import { directions, type Card, type CardProgress, type Direction, type Review, type Settings } from '../domain/models'
import type {
  CardProgressRepository,
  CardRepository,
  Repositories,
  ReviewRepository,
  SettingsRepository,
} from './repositories'

class VocabularyDatabase extends Dexie {
  declare seeds: Table<{ id: string }, string>
  declare cards: Table<Card, string>
  declare progress: Table<CardProgress, [string, Direction]>
  declare reviews: Table<Review, string>
  declare settings: Table<Settings, number>

  constructor(name: string) {
    super(name)
    this.version(1).stores({
      cards: 'id',
      progress: '[cardId+direction], direction',
      reviews: 'id, cardId',
      settings: '', // The single settings object uses an external key.
    })
    this.version(2).stores({ seeds: 'id' })
  }
}

class IndexedDbCardRepository implements CardRepository {
  constructor(private readonly db: VocabularyDatabase) {}

  processedSeedIds() {
    return this.db.seeds.toCollection().primaryKeys()
  }

  async insertSeeds(additions: Card[], processedIds: string[]) {
    const { seeds, cards, progress } = this.db
    await this.db.transaction('rw', seeds, cards, progress, async () => {
      if (additions.length) {
        await progress.toCollection().modify(entry => { entry.position += additions.length })
        await cards.bulkAdd(additions)
        await progress.bulkAdd(additions.flatMap((card, index) => directions.map(direction => ({
          cardId: card.id, direction, position: index + 1, consecutiveSuccesses: 0 as const,
        }))))
      }
      await seeds.bulkAdd(processedIds.map(id => ({ id })))
    })
  }

  async get(id: string): Promise<Card | undefined> {
    return this.db.cards.get(id)
  }

  async list(): Promise<Card[]> {
    return this.db.cards.toArray()
  }

  async save(card: Card): Promise<void> {
    const { cards, progress } = this.db
    await this.db.transaction('rw', cards, progress, async () => {
      if (!(await cards.get(card.id))) {
        await progress.toCollection().modify(entry => { entry.position++ })
        await progress.bulkAdd(directions.map(direction => ({
          cardId: card.id, direction, position: 1, consecutiveSuccesses: 0,
        })))
      }
      await cards.put(card)
    })
  }

  async remove(id: string): Promise<void> {
    const { cards, progress, reviews } = this.db
    await this.db.transaction('rw', cards, progress, reviews, async () => {
      for (const direction of directions) {
        const removed = await progress.get([id, direction])
        if (!removed) continue
        await progress.delete([id, direction])
        await progress.where('direction').equals(direction)
          .filter(entry => entry.position > removed.position)
          .modify(entry => { entry.position-- })
      }
      await reviews.where('cardId').equals(id).delete()
      await cards.delete(id)
    })
  }
}

class IndexedDbCardProgressRepository implements CardProgressRepository {
  constructor(private readonly db: VocabularyDatabase) {}

  async get(cardId: string, direction: Direction): Promise<CardProgress | undefined> {
    return this.db.progress.get([cardId, direction])
  }

  async list(direction: Direction): Promise<CardProgress[]> {
    return this.db.progress.where('direction').equals(direction).sortBy('position')
  }

  async shiftRange(direction: Direction, from: number, through: number, delta: 1 | -1): Promise<void> {
    await this.db.progress.where('direction').equals(direction)
      .filter(entry => entry.position >= from && entry.position <= through)
      .modify(entry => { entry.position += delta })
  }

  async save(entry: CardProgress): Promise<void> {
    if (!Number.isInteger(entry.position) || entry.position < 1) throw new Error('Ungültige Position')
    await this.db.transaction('rw', this.db.progress, async () => {
      if (!(await this.get(entry.cardId, entry.direction))) throw new Error('Unbekannter Fortschrittseintrag')
      await this.db.progress.put(entry)
    })
  }
}

class IndexedDbReviewRepository implements ReviewRepository {
  constructor(private readonly db: VocabularyDatabase) {}

  async move(fromId: string, toId: string) {
    await this.db.reviews.where('cardId').equals(fromId).modify({ cardId: toId })
  }

  async add(review: Review): Promise<void> {
    const { cards, reviews } = this.db
    await this.db.transaction('rw', cards, reviews, async () => {
      if (!(await cards.get(review.cardId))) throw new Error('Unbekannte Karte')
      await reviews.add(review)
    })
  }

  async list(): Promise<Review[]> {
    return this.db.reviews.toArray()
  }
}

class IndexedDbSettingsRepository implements SettingsRepository {
  constructor(private readonly db: VocabularyDatabase) {}

  async get(): Promise<Settings | undefined> {
    return this.db.settings.get(1)
  }

  async save(value: Settings): Promise<void> {
    await this.db.settings.put(value, 1)
  }
}

export class IndexedDbRepositories implements BackupStore {
  private readonly db: VocabularyDatabase
  readonly cards: CardRepository
  readonly progress: CardProgressRepository
  readonly reviews: ReviewRepository
  readonly settings: SettingsRepository

  constructor(name = 'vocabulary-cards') {
    this.db = new VocabularyDatabase(name)
    this.cards = new IndexedDbCardRepository(this.db)
    this.progress = new IndexedDbCardProgressRepository(this.db)
    this.reviews = new IndexedDbReviewRepository(this.db)
    this.settings = new IndexedDbSettingsRepository(this.db)
  }

  // Await only database work inside the callback, so IndexedDB keeps the transaction active.
  async transaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T> {
    return this.db.transaction('rw', this.db.tables, () => work(this))
  }

  async replaceAll(backup: Backup) {
    const { cards, settings, seeds, progress, reviews } = this.db
    await this.db.transaction('rw', this.db.tables, async () => {
      for (const table of this.db.tables) await table.clear()
      await settings.put(backup.settings, 1)
      await cards.bulkAdd(backup.cards)
      await seeds.bulkAdd(backup.seedIds.map(id => ({ id })))
      await progress.bulkAdd(backup.progress)
      await reviews.bulkAdd(backup.reviews)
    })
  }

  close(): void {
    this.db.close()
  }
}
