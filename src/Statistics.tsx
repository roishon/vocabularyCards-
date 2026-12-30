import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { directions, type Card, type Direction, type Review } from './domain/models'
import { statistics } from './services/statistics'
import { phrase } from './services/CardService'

export function Statistics({ cards, history }: { cards: Card[]; history: Review[] }) {
  const { t, i18n } = useTranslation()
  const [filter, setFilter] = useState<Direction>()
  const { average, today, distribution, mistakes, trend } = statistics(history, filter)
  const format = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 })
  const arrow = i18n.dir() === 'rtl' ? ' ← ' : ' → '
  const byId = new Map(cards.map(c => [c.id, c]))
  return (
    <section className="panel stats">
      <select aria-label={t('switchDirection')} value={filter ?? ''}
        onChange={e => setFilter(directions.find(d => d === e.target.value))}>
        <option value="">{t('all')}</option>
        <option value={directions[0]}>{t('word') + arrow + t('translation')}</option>
        <option value={directions[1]}>{t('translation') + arrow + t('word')}</option>
      </select>
      <dl>
        <div><dt>{t('total')}</dt><dd>{cards.length}</dd></div>
        <div><dt>{t('today')}</dt><dd>{today}</dd></div>
        <div><dt>{t('average')}</dt><dd>{average === null ? '—' : format.format(average)}</dd></div>
      </dl>
      <article><h3>{t('distribution')}</h3>
        {distribution.map((n, i) => <div className="bar" key={i}>
          {i + 1}<progress aria-label={String(i + 1)} value={n} max={Math.max(1, ...distribution)} />{n}
        </div>)}
      </article>
      <article><h3>{t('trend')}</h3>
        {trend.length === 0 && t('noData')}
        <div className="trend">{trend.map(({ day, average }) => <div key={day}>
          {format.format(average)}
          <i style={{ height: average * 20 }} />
          <time dateTime={day}>{new Date(day + 'T12:00').toLocaleDateString(i18n.language)}</time>
        </div>)}</div>
      </article>
      <article><h3>{t('mistakes')}</h3>
        {!mistakes.length && t('noData')}
        {mistakes.map(([id, count]) => {
          const card = byId.get(id)
          return card && <p key={id}><bdi>{phrase(card.targetSide)}</bdi> · <bdi>{phrase(card.originSide)}</bdi> — {count}</p>
        })}
      </article>
    </section>
  )
}
