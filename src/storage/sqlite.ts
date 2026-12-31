import { directions, type Card, type CardProgress, type CardSide, type Direction, type Language, type Review, type Settings } from '../domain/models'
import type { CardProgressRepository, CardRepository, Repositories, ReviewRepository, SettingsRepository, TransactionalStore } from './repositories'

type Value = string | number | null
export interface SqlDriver {
  execute(sql: string): Promise<void>
  run(sql: string, values: Value[]): Promise<void>
  rows<T>(sql: string, values: Value[]): Promise<T[]>
  begin(): Promise<void>
  commit(): Promise<void>
  rollback(): Promise<void>
}

const schema = `
CREATE TABLE IF NOT EXISTS seed_imports (id TEXT PRIMARY KEY NOT NULL);
CREATE TABLE IF NOT EXISTS cards (
  id TEXT PRIMARY KEY NOT NULL, word_type TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS card_sides (
  id INTEGER PRIMARY KEY, card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  side_type TEXT NOT NULL CHECK(side_type IN ('TARGET','ORIGIN')), language TEXT NOT NULL,
  word TEXT NOT NULL, article TEXT, verb_form_1 TEXT, verb_form_2 TEXT, verb_form_3 TEXT,
  UNIQUE(card_id, side_type)
);
CREATE TABLE IF NOT EXISTS card_progress (
  card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK(direction IN ('TARGET_TO_ORIGIN','ORIGIN_TO_TARGET')),
  position INTEGER NOT NULL CHECK(position >= 1),
  consecutive_successes INTEGER NOT NULL DEFAULT 0 CHECK(consecutive_successes BETWEEN 0 AND 3),
  last_rating INTEGER CHECK(last_rating BETWEEN 1 AND 5), last_reviewed_at TEXT,
  PRIMARY KEY(card_id, direction)
);
CREATE INDEX IF NOT EXISTS idx_progress_direction_position ON card_progress(direction, position);
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY NOT NULL, card_id TEXT NOT NULL REFERENCES cards(id) ON DELETE CASCADE,
  direction TEXT NOT NULL CHECK(direction IN ('TARGET_TO_ORIGIN','ORIGIN_TO_TARGET')),
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), reviewed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reviews_card ON reviews(card_id);
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK(id = 1), target_language TEXT NOT NULL, origin_languages TEXT NOT NULL,
  ui_language TEXT NOT NULL, theme TEXT NOT NULL, learning_direction TEXT NOT NULL
);`

// A single connection must not interleave two callers' transactions.
type Run = <T>(work: (db: SqlDriver) => Promise<T>) => Promise<T>

interface CardRow {
  id: string
  created_at: string
  updated_at: string
  word_type: Card['wordType'] | null
  side_type: 'TARGET' | 'ORIGIN'
  language: Language
  word: string
  article: string | null
  verb_form_1: string | null
  verb_form_2: string | null
  verb_form_3: string | null
}

function decodeSide(row: CardRow): CardSide {
  const forms = [row.verb_form_1, row.verb_form_2, row.verb_form_3].filter(Boolean)
  return {
    language: row.language, word: row.word,
    ...(row.article && { article: row.article }),
    ...(forms.length && { verbForms: forms as CardSide['verbForms'] }),
  }
}

class SqlCards implements CardRepository {
  constructor(private readonly run: Run) {}

  private select(id?: string) {
    return this.run(async db => {
      const rows = await db.rows<CardRow>(
        'SELECT c.id,c.created_at,c.updated_at,c.word_type,s.side_type,s.language,s.word,s.article,s.verb_form_1,s.verb_form_2,s.verb_form_3 FROM cards c JOIN card_sides s ON s.card_id=c.id'
        + (id === undefined ? '' : ' WHERE c.id=?'), id === undefined ? [] : [id])
      const origins = new Map(rows.filter(r => r.side_type === 'ORIGIN').map(r => [r.id, r]))
      return rows.filter(r => r.side_type === 'TARGET').map(row => ({
        id: row.id, createdAt: new Date(row.created_at), updatedAt: new Date(row.updated_at),
        ...(row.word_type && { wordType: row.word_type }),
        targetSide: decodeSide(row), originSide: decodeSide(origins.get(row.id)!),
      } as Card))
    })
  }

  list() { return this.select() }
  async get(id: string) { return (await this.select(id))[0] }

  processedSeedIds() {
    return this.run(async db => (await db.rows<{ id: string }>('SELECT id FROM seed_imports', [])).map(row => row.id))
  }

  insertSeeds(additions: Card[], processedIds: string[]) {
    return this.run(async db => {
      if (additions.length) await db.run('UPDATE card_progress SET position=position+?', [additions.length])
      for (const [index, card] of additions.entries()) {
        await this.insert(db, card, index + 1)
        await this.saveSides(db, card)
      }
      for (const id of processedIds) await db.run('INSERT INTO seed_imports VALUES (?)', [id])
    })
  }

  private async insert(db: SqlDriver, card: Card, position: number) {
    await db.run('INSERT INTO cards VALUES (?,?,?,?)',
      [card.id, card.wordType ?? null, card.createdAt.toISOString(), card.updatedAt.toISOString()])
    for (const direction of directions) {
      await db.run('INSERT INTO card_progress(card_id,direction,position) VALUES (?,?,?)', [card.id, direction, position])
    }
  }

  save(card: Card) {
    return this.run(async db => {
      const exists = (await db.rows('SELECT id FROM cards WHERE id=?', [card.id])).length > 0
      if (exists) {
        await db.run('UPDATE cards SET word_type=?,updated_at=? WHERE id=?',
          [card.wordType ?? null, card.updatedAt.toISOString(), card.id])
        await db.run('DELETE FROM card_sides WHERE card_id=?', [card.id])
      } else {
        await db.run('UPDATE card_progress SET position=position+1', [])
        await this.insert(db, card, 1)
      }
      await this.saveSides(db, card)
    })
  }

  private async saveSides(db: SqlDriver, card: Card) {
    for (const type of ['TARGET', 'ORIGIN']) {
      const side = type === 'TARGET' ? card.targetSide : card.originSide
      const forms = side.verbForms ?? []
      await db.run('INSERT INTO card_sides(card_id,side_type,language,word,article,verb_form_1,verb_form_2,verb_form_3) VALUES (?,?,?,?,?,?,?,?)',
        [card.id, type, side.language, side.word, side.article ?? null, forms[0] ?? null, forms[1] ?? null, forms[2] ?? null])
    }
  }

  remove(id: string) {
    return this.run(async db => {
      const rows = await db.rows<{ direction: Direction; position: number }>(
        'SELECT direction,position FROM card_progress WHERE card_id=?', [id])
      await db.run('DELETE FROM cards WHERE id=?', [id])
      for (const row of rows) {
        await db.run('UPDATE card_progress SET position=position-1 WHERE direction=? AND position>?', [row.direction, row.position])
      }
    })
  }
}

class SqlProgress implements CardProgressRepository {
  constructor(private readonly run: Run) {}

  async get(id: string, direction: Direction) {
    return (await this.list(direction)).find(item => item.cardId === id)
  }

  list(direction: Direction) {
    return this.run(async db => {
      const rows = await db.rows<{
        card_id: string; position: number; consecutive_successes: CardProgress['consecutiveSuccesses']
        last_rating: CardProgress['lastRating'] | null; last_reviewed_at: string | null
      }>('SELECT * FROM card_progress WHERE direction=? ORDER BY position', [direction])
      return rows.map(row => ({
        cardId: row.card_id, direction, position: row.position, consecutiveSuccesses: row.consecutive_successes,
        ...(row.last_rating && { lastRating: row.last_rating }),
        ...(row.last_reviewed_at && { lastReviewedAt: new Date(row.last_reviewed_at) }),
      }))
    })
  }

  async shiftRange(direction: Direction, from: number, through: number, delta: 1 | -1): Promise<void> {
    await this.run(db => db.run(
      'UPDATE card_progress SET position=position+? WHERE direction=? AND position BETWEEN ? AND ?',
      [delta, direction, from, through],
    ))
  }

  save(entry: CardProgress) {
    return this.run(async db => {
      if (!Number.isInteger(entry.position) || entry.position < 1) throw new Error('Invalid position')
      if (!(await db.rows('SELECT card_id FROM card_progress WHERE card_id=? AND direction=?', [entry.cardId, entry.direction])).length) {
        throw new Error('Missing progress')
      }
      await db.run('UPDATE card_progress SET position=?,consecutive_successes=?,last_rating=?,last_reviewed_at=? WHERE card_id=? AND direction=?',
        [entry.position, entry.consecutiveSuccesses, entry.lastRating ?? null, entry.lastReviewedAt?.toISOString() ?? null, entry.cardId, entry.direction])
    })
  }
}

class SqlReviews implements ReviewRepository {
  constructor(private readonly run: Run) {}

  move(fromId: string, toId: string) {
    return this.run(db => db.run('UPDATE reviews SET card_id=? WHERE card_id=?', [toId, fromId]))
  }

  add(review: Review) {
    return this.run(db => db.run('INSERT INTO reviews VALUES (?,?,?,?,?)',
      [review.id, review.cardId, review.direction, review.rating, review.reviewedAt.toISOString()]))
  }

  list() {
    return this.run(async db => {
      const rows = await db.rows<{ id: string; card_id: string; rating: Review['rating']; direction: Direction; reviewed_at: string }>(
        'SELECT * FROM reviews ORDER BY reviewed_at', [])
      return rows.map(r => ({ id: r.id, cardId: r.card_id, rating: r.rating, direction: r.direction, reviewedAt: new Date(r.reviewed_at) }))
    })
  }
}

class SqlSettings implements SettingsRepository {
  constructor(private readonly run: Run) {}

  get() {
    return this.run(async db => {
      const [row] = await db.rows<{
        target_language: Language; origin_languages: string; ui_language: Language
        theme: Settings['theme']; learning_direction: Direction
      }>('SELECT * FROM settings WHERE id=1', [])
      return row && {
        targetLanguage: row.target_language, originLanguages: JSON.parse(row.origin_languages) as Language[],
        uiLanguage: row.ui_language, theme: row.theme, learningDirection: row.learning_direction,
      }
    })
  }

  save(s: Settings) {
    return this.run(db => db.run('INSERT OR REPLACE INTO settings VALUES (1,?,?,?,?,?)',
      [s.targetLanguage, JSON.stringify(s.originLanguages), s.uiLanguage, s.theme, s.learningDirection]))
  }
}

class SqlRepositories implements Repositories {
  readonly cards: CardRepository
  readonly progress: CardProgressRepository
  readonly reviews: ReviewRepository
  readonly settings: SettingsRepository
  constructor(run: Run) {
    this.cards = new SqlCards(run)
    this.progress = new SqlProgress(run)
    this.reviews = new SqlReviews(run)
    this.settings = new SqlSettings(run)
  }
}

export class SqliteStore extends SqlRepositories implements TransactionalStore {
  private readonly scoped: Repositories
  private readonly run: Run

  private constructor(db: SqlDriver) {
    let queue = Promise.resolve()
    const run: Run = work => {
      const result = queue.then(async () => {
        await db.begin()
        try {
          const value = await work(db)
          await db.commit()
          return value
        } catch (error) {
          await db.rollback()
          throw error
        }
      })
      queue = result.then(() => undefined, () => undefined)
      return result
    }
    super(run)
    this.run = run
    this.scoped = new SqlRepositories(work => work(db))
  }

  static async open(db: SqlDriver) {
    await db.execute('PRAGMA foreign_keys=ON;')
    await db.execute(schema)
    return new SqliteStore(db)
  }

  transaction<T>(work: (repositories: Repositories) => Promise<T>) {
    return this.run(() => work(this.scoped))
  }
}
