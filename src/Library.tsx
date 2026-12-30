import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Card } from './domain/models'
import { phrase, type CardService } from './services/CardService'
import { Flag } from './LanguageSetup'

interface Props {
  cards: Card[]
  service: CardService
  edit: (card?: Card) => void
  remove: (id: string) => Promise<void>
  busy: boolean
}

export function Library({ cards, service, edit, remove, busy }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [confirm, setConfirm] = useState<string>()
  const results = cards.filter(card => service.matches(card, query))
  return (
    <section className="panel">
      <div className="controls">
        <input type="search" dir="auto" aria-label={t('search')} placeholder={t('search')}
          value={query} onChange={e => { setConfirm(undefined); setQuery(e.target.value) }} />
        <button className="primary" onClick={() => edit()}>+ {t('newCard')}</button>
      </div>
      {!results.length && <p>{t('empty')}</p>}
      {results.map(card => <article key={card.id} className="row">
        <div><bdi>{phrase(card.targetSide)}</bdi><br />
          <small><Flag code={card.originSide.language} /> <bdi>{phrase(card.originSide)}</bdi></small>
        </div>
        {confirm === card.id ? <div role="alert">
          <div>{t('deleteQuestion', { word: phrase(card.targetSide) })}</div>
          <button className="secondary" disabled={busy} onClick={() => setConfirm(undefined)}>{t('cancel')}</button>
          <button className="secondary danger" disabled={busy} onClick={() => void remove(card.id)}>{t('remove')}</button>
        </div> : <div>
          <button className="secondary" onClick={() => edit(card)}>{t('edit')}</button>
          <button className="secondary danger" onClick={() => setConfirm(card.id)}>{t('remove')}</button>
        </div>}
      </article>)}
    </section>
  )
}
