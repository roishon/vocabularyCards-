import type { Card, CardSide, Direction, Language, Settings, WordType } from '../domain/models'
import type { CardProgressRepository, CardRepository } from '../storage/repositories'

export interface NewCard {
  word: string
  article: string
  translation: string
  translationArticle: string
  origin: Language
  wordType?: WordType
  targetForms?: string[]
  originForms?: string[]
}

export function phrase(side: CardSide) {
  return [side.article, side.word].filter(Boolean).join(' ')
}

function side(language: Language, word: string, article: string) {
  return { language, word: word.trim(), ...(article.trim() && { article: article.trim() }) }
}

function forms(values: string[] = []) {
  const clean = values.map(value => value.trim()).filter(Boolean)
  if (clean.length > 3) throw new Error('Too many verb forms')
  return clean.length ? { verbForms: clean as CardSide['verbForms'] } : {}
}

function normalize(text: string) {
  return text.normalize().trim().toLowerCase()
}

// Existing cards use slashes for alternatives. Only parse the target word,
// never the article, translations or conjugations.
export function targetWords(word: string) {
  const seen = new Set<string>()
  return word.split('/').map(value => value.trim()).filter(value => {
    const key = normalize(value)
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export class CardService {
  constructor(
    private readonly cards: CardRepository,
    private readonly progress: CardProgressRepository,
  ) {}

  async first(direction: Direction): Promise<Card | undefined> {
    const [first] = await this.progress.list(direction)
    return first ? this.cards.get(first.cardId) : undefined
  }

  list() { return this.cards.list() }
  remove(id: string) { return this.cards.remove(id) }

  matches(card: Card, query: string) {
    return [card.targetSide, card.originSide].some(s =>
      [phrase(s), ...(s.verbForms ?? [])].some(text => normalize(text).includes(normalize(query))))
  }

  async duplicates(word: string, except?: string) {
    const requested = new Set(targetWords(word).map(normalize))
    return (await this.list()).filter(c => c.id !== except &&
      targetWords(c.targetSide.word).some(value => requested.has(normalize(value))))
  }

  async create(settings: Settings, input: NewCard, existing?: Card): Promise<Card> {
    if (!input.word.trim() || !input.translation.trim()) throw new Error('Missing word or translation')
    if (!settings.originLanguages.includes(input.origin)) throw new Error('Inactive translation language')
    if (existing && !(await this.cards.get(existing.id))) throw new Error('Missing card')

    const now = new Date()
    const base = { id: existing?.id ?? crypto.randomUUID(), createdAt: existing?.createdAt ?? now, updatedAt: now }
    const targetSide = side(settings.targetLanguage, input.word, input.article)
    const originSide = side(input.origin, input.translation, input.translationArticle)
    const card: Card = input.wordType === 'VERB' ? {
      ...base, wordType: 'VERB',
      targetSide: { ...targetSide, ...forms(input.targetForms) },
      originSide: { ...originSide, ...forms(input.originForms) },
    } : { ...base, targetSide, originSide, ...(input.wordType && { wordType: input.wordType }) }
    await this.cards.save(card)
    return card
  }
}
