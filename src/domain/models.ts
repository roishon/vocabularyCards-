export type Language = 'DE' | 'EN' | 'ES' | 'HE'
export type Theme = 'LIGHT' | 'DARK'
export const directions = ['TARGET_TO_ORIGIN', 'ORIGIN_TO_TARGET'] as const
export type Direction = typeof directions[number]
export type Rating = 1 | 2 | 3 | 4 | 5
export const wordTypes = [
  'NOUN', 'VERB', 'ADJECTIVE', 'ADVERB', 'PRONOUN',
  'PREPOSITION', 'CONJUNCTION', 'ARTICLE', 'OTHER',
] as const
export type WordType = typeof wordTypes[number]

export interface CardSide {
  language: Language
  word: string
  article?: string
  verbForms?: [] | [string] | [string, string] | [string, string, string]
}

type NonVerbSide = CardSide & { verbForms?: never }

export type Card = {
  id: string
  createdAt: Date
  updatedAt: Date
} & (
  | { wordType: 'VERB'; targetSide: CardSide; originSide: CardSide }
  | { wordType?: Exclude<WordType, 'VERB'>; targetSide: NonVerbSide; originSide: NonVerbSide }
)

export interface CardProgress {
  cardId: string
  direction: Direction
  position: number
  consecutiveSuccesses: 0 | 1 | 2 | 3
  lastRating?: Rating
  lastReviewedAt?: Date
}

export interface Review {
  id: string
  cardId: string
  direction: Direction
  rating: Rating
  reviewedAt: Date
}

export interface Settings {
  targetLanguage: Language
  originLanguages: Language[]
  uiLanguage: Language
  theme: Theme
  learningDirection: Direction
}
