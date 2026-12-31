import type { Card, CardProgress, Direction, Review, Settings } from '../domain/models'

export interface CardRepository {
  processedSeedIds(): Promise<string[]>
  insertSeeds(cards: Card[], processedIds: string[]): Promise<void>
  get(id: string): Promise<Card | undefined>
  list(): Promise<Card[]>
  save(card: Card): Promise<void>
  remove(id: string): Promise<void>
}

export interface CardProgressRepository {
  get(cardId: string, direction: Direction): Promise<CardProgress | undefined>
  list(direction: Direction): Promise<CardProgress[]>
  shiftRange(direction: Direction, from: number, through: number, delta: 1 | -1): Promise<void>
  save(progress: CardProgress): Promise<void>
}

export interface ReviewRepository {
  move(fromId: string, toId: string): Promise<void>
  add(review: Review): Promise<void>
  list(): Promise<Review[]>
}

export interface SettingsRepository {
  get(): Promise<Settings | undefined>
  save(settings: Settings): Promise<void>
}

export interface Repositories {
  cards: CardRepository
  progress: CardProgressRepository
  reviews: ReviewRepository
  settings: SettingsRepository
}

export interface TransactionalStore extends Repositories {
  transaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T>
}
