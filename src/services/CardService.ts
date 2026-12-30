import type { Card, Direction, Language, Settings, WordType } from '../domain/models'
import type { CardProgressRepository, CardRepository } from '../storage/repositories'

export interface NewCard {
  word: string
  article: string
  translation: string
  translationArticle: string
  origin: Language
  wordType?: WordType
}

function side(language: Language, word: string, article: string) {
  return { language, word: word.trim(), ...(article.trim() && { article: article.trim() }) }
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

  async create(settings: Settings, input: NewCard): Promise<Card> {
    if (!input.word.trim() || !input.translation.trim()) throw new Error('Missing word or translation')
    if (!settings.originLanguages.includes(input.origin)) throw new Error('Inactive translation language')

    const now = new Date()
    const card: Card = {
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      targetSide: side(settings.targetLanguage, input.word, input.article),
      originSide: side(input.origin, input.translation, input.translationArticle),
      ...(input.wordType && { wordType: input.wordType }),
    }
    await this.cards.save(card)
    return card
  }
}
