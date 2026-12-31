import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Card } from './domain/models'
import { phrase, type CardService } from './services/CardService'
import { Flag } from './LanguageSetup'

interface Props {
  cards: Card[]
  service: CardService
  edit: (card?: Card) => void
  open: (id: string) => Promise<void>
  remove: (id: string) => Promise<void>
  busy: boolean
}

export function Library({ cards, service, edit, open, remove, busy }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [confirm, setConfirm] = useState<string>()
  const results = cards.map(card => service.searchMatch(card, query)).filter(match => match !== undefined)
  return (
    <section className="panel">
      <div className="controls">
        <input type="search" dir="auto" aria-label={t('search')} placeholder={t('search')}
          enterKeyHint="go" autoComplete="off" disabled={busy}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && !confirm && query.trim() && results.length === 1) {
              event.preventDefault()
              void open(results[0].card.id)
            }
          }}
          value={query} onChange={e => { setConfirm(undefined); setQuery(e.target.value) }} />
        <button className="primary" onClick={() => edit()}>+ {t('newCard')}</button>
      </div>
      <div role="status" className="search-status">
        {results.length ? query.trim() && t('resultCount', { count: results.length }) : t('empty')}
      </div>
      {results.map(({ card, form }) => <article key={card.id} className="row">
        <button type="button" className="open-card" disabled={busy || confirm === card.id}
          onClick={() => void open(card.id)}>
          <span><bdi>{phrase(card.targetSide)}</bdi><br />
            <small><Flag code={card.originSide.language} /> <bdi>{phrase(card.originSide)}</bdi></small>
            {form && <small className="matched-form"><bdi>{form}</bdi></small>}
          </span>
          <span className="open-label">{t('openCard')} <span aria-hidden="true">→</span></span>
        </button>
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
