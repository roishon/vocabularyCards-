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

// Treat punctuation and synonym separators as word boundaries in every script.
function searchable(text: string) {
  return normalize(text).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
}

function startsWord(text: string, prefix: string) {
  return (' ' + searchable(text)).includes(' ' + prefix)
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

  searchMatch(card: Card, query: string) {
    if (!query.trim()) return { card }
    const prefix = searchable(query)
    if (!prefix) return
    const sides = [card.targetSide, card.originSide]
    // A single letter such as D should not match every German noun via its article.
    if (sides.some(side => startsWord(prefix.includes(' ') ? phrase(side) : side.word, prefix))) {
      return { card }
    }
    for (const side of sides) {
      const form = side.verbForms?.find(value => startsWord(value, prefix))
      if (form) return { card, form }
    }
  }

  matches(card: Card, query: string) {
    return !!this.searchMatch(card, query)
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
