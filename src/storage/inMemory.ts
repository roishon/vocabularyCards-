import { directions, type Card, type CardProgress, type Direction, type Review, type Settings } from '../domain/models'
import type {
  CardProgressRepository,
  CardRepository,
  Repositories,
  TransactionalStore,
  ReviewRepository,
  SettingsRepository,
} from './repositories'

// One database per test. Copy values on read and write to avoid shared mutable records.
class InMemoryDatabase {
  readonly seeds = new Set<string>()
  readonly cards = new Map<string, Card>()
  readonly progress: CardProgress[] = []
  readonly reviews = new Map<string, Review>()
  settings?: Settings
}

class InMemoryCardRepository implements CardRepository {
  constructor(private readonly db: InMemoryDatabase) {}

  async processedSeedIds() { return [...this.db.seeds] }

  async insertSeeds(additions: Card[], processedIds: string[]) {
    for (const card of [...additions].reverse()) await this.save(card)
    for (const id of processedIds) this.db.seeds.add(id)
  }

  async get(id: string): Promise<Card | undefined> {
    return structuredClone(this.db.cards.get(id))
  }

  async list(): Promise<Card[]> {
    return structuredClone([...this.db.cards.values()])
  }

  async save(card: Card): Promise<void> {
    const copy = structuredClone(card)
    if (!this.db.cards.has(card.id)) {
      for (const entry of this.db.progress) entry.position++
      for (const direction of directions) {
        this.db.progress.push({ cardId: card.id, direction, position: 1, consecutiveSuccesses: 0 })
      }
    }
    this.db.cards.set(card.id, copy)
  }

  async remove(id: string): Promise<void> {
    if (!this.db.cards.delete(id)) return
    const { progress, reviews } = this.db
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
  }
}

class InMemoryCardProgressRepository implements CardProgressRepository {
  constructor(private readonly db: InMemoryDatabase) {}

  async get(cardId: string, direction: Direction): Promise<CardProgress | undefined> {
    return structuredClone(this.db.progress.find(p => p.cardId === cardId && p.direction === direction))
  }

  async list(direction: Direction): Promise<CardProgress[]> {
    const entries = this.db.progress.filter(p => p.direction === direction)
    return structuredClone(entries.sort((a, b) => a.position - b.position))
  }

  async shiftRange(direction: Direction, from: number, through: number, delta: 1 | -1): Promise<void> {
    for (const entry of this.db.progress) {
      if (entry.direction === direction && entry.position >= from && entry.position <= through) entry.position += delta
    }
  }

  async save(entry: CardProgress): Promise<void> {
    const index = this.db.progress.findIndex(p => p.cardId === entry.cardId && p.direction === entry.direction)
    if (index < 0) throw new Error('Unbekannter Fortschrittseintrag')
    if (!Number.isInteger(entry.position) || entry.position < 1) throw new Error('Ungültige Position')
    this.db.progress[index] = structuredClone(entry)
  }
}

class InMemoryReviewRepository implements ReviewRepository {
  constructor(private readonly db: InMemoryDatabase) {}

  async move(fromId: string, toId: string) {
    for (const review of this.db.reviews.values()) {
      if (review.cardId === fromId) review.cardId = toId
    }
  }

  async add(review: Review): Promise<void> {
    if (!this.db.cards.has(review.cardId)) throw new Error('Unbekannte Karte')
    if (this.db.reviews.has(review.id)) throw new Error('Bewertung existiert bereits')
    this.db.reviews.set(review.id, structuredClone(review))
  }

  async list(): Promise<Review[]> {
    return structuredClone([...this.db.reviews.values()])
  }
}

class InMemorySettingsRepository implements SettingsRepository {
  constructor(private readonly db: InMemoryDatabase) {}

  async get(): Promise<Settings | undefined> {
    return structuredClone(this.db.settings)
  }

  async save(value: Settings): Promise<void> {
    this.db.settings = structuredClone(value)
  }
}

export class InMemoryRepositories implements TransactionalStore {
  readonly cards: CardRepository
  readonly progress: CardProgressRepository
  readonly reviews: ReviewRepository
  readonly settings: SettingsRepository

  async transaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T> {
    const snapshot = structuredClone(this.db)
    try { return await work(this) }
    catch (error) {
      Object.assign(this.db, snapshot)
      throw error
    }
  }

  private readonly db = new InMemoryDatabase()

  constructor() {
    const db = this.db
    this.cards = new InMemoryCardRepository(db)
    this.progress = new InMemoryCardProgressRepository(db)
    this.reviews = new InMemoryReviewRepository(db)
    this.settings = new InMemorySettingsRepository(db)
  }
}
