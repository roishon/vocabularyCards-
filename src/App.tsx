import { BackupPanel } from './BackupPanel'
import type { BackupStore } from './services/backup'
import { Library } from './Library'
import { Statistics } from './Statistics'
import { ratings, type LearningService } from './services/LearningService'
import type { Review, Rating } from './domain/models'
import { CardForm } from './CardForm'
import { targetWords, type CardService } from './services/CardService'
import { I18nextProvider, useTranslation } from 'react-i18next'
import { createTranslations, detectLanguage, languageCodes, nativeNames } from './i18n'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { Language, Settings, Card } from './domain/models'
import { Flag, languages, LanguageSetup } from './LanguageSetup'
import type { SettingsService, Appearance } from './services/SettingsService'

// Until the target language is chosen there is no complete Settings record yet.
function initialAppearance(): Appearance {
  const uiLanguage = detectLanguage(navigator.languages.length ? navigator.languages : [navigator.language])
  try {
    const draft = localStorage.getItem('setup.language')
    return {
      uiLanguage: languageCodes.find(code => code === draft) ?? uiLanguage,
      theme: localStorage.getItem('setup.theme') === 'DARK' ? 'DARK' : 'LIGHT',
    }
  } catch {
    return { uiLanguage, theme: 'LIGHT' }
  }
}

export default function App({ service, cardService, learning, backupStore }: {
  backupStore?: BackupStore
  service: SettingsService
  cardService: CardService
  learning: LearningService
}) {
  const [draft, setDraft] = useState(initialAppearance)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [settings, setSettings] = useState<Settings>()
  const [page, setPage] = useState<'learn' | 'library' | 'stats'>('learn')
  const [cards, setCards] = useState<Card[]>([])
  const [editing, setEditing] = useState<Card>()
  const [history, setHistory] = useState<Review[]>([])
  const [card, setCard] = useState<Card>()
  const [status, setStatus] = useState<'loading' | 'editing' | 'creating' | 'ready' | 'error'>('loading')

  useLayoutEffect(() => {
    if (window.scrollY) window.scrollTo(0, 0)
  }, [page, status])

  const { uiLanguage, theme } = settings ?? draft
  const i18n = useMemo(() => createTranslations(uiLanguage), [uiLanguage])
  const t = i18n.t.bind(i18n)

  useLayoutEffect(() => {
    document.documentElement.lang = i18n.language
    document.documentElement.dir = i18n.dir()
    document.documentElement.dataset.theme = theme
    document.title = i18n.t('title')
  }, [i18n, theme])

  async function changeAppearance(change: Partial<Appearance>) {
    setFailed(false)
    setSaving(true)
    try {
      if (settings) {
        setSettings(await service.saveAppearance(change))
      } else {
        setDraft({ ...draft, ...change })
        if (change.uiLanguage) localStorage.setItem('setup.language', change.uiLanguage)
        if (change.theme) localStorage.setItem('setup.theme', change.theme)
      }
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  async function perform(action: () => Promise<void>) {
    if (saving) return
    setSaving(true)
    setFailed(false)
    try { await action() }
    catch { setFailed(true) }
    finally { setSaving(false) }
  }

  async function navigate(next: typeof page) {
    await perform(async () => {
      if (next === 'learn' && settings) setCard(await cardService.first(settings.learningDirection))
      if (next !== 'learn') setCards(await cardService.list())
      if (next === 'stats') setHistory(await learning.history())
      setPage(next)
      setStatus('ready')
    })
  }

  function edit(existing?: Card) {
    setEditing(existing)
    setStatus('creating')
  }

  useEffect(() => {
    let active = true
    service.initialize().then(async saved => {
      const first = saved && await cardService.first(saved.learningDirection)
      if (!active) return
      setCard(first)
      setSettings(saved)
      setStatus(saved?.originLanguages.length ? 'ready' : 'editing')
    }).catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [service, cardService])

  return (
    <I18nextProvider i18n={i18n}>
      <main>
        <header>
          <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
            <rect x="3" y="6" width="21" height="26" rx="4" fill="#ffb057" transform="rotate(-12 14 19)" />
            <rect x="12" y="4" width="21" height="26" rx="4" fill="#314fcc" transform="rotate(8 22 17)" />
            <path d="m18 17 3 4 7-7" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <h1>{t('title')}</h1>
          <div className="preferences">
            <select aria-label={t('ui')} value={uiLanguage} disabled={saving || status === 'loading'}
              onChange={event => void changeAppearance({ uiLanguage: event.target.value as Language })}>
              {languageCodes.map(code => <option key={code} value={code} lang={code.toLowerCase()} dir="auto">
                {nativeNames[code]}
              </option>)}
            </select>
            <button type="button" aria-label={t(theme === 'LIGHT' ? 'dark' : 'light')}
              title={t(theme === 'LIGHT' ? 'dark' : 'light')} disabled={saving || status === 'loading'}
              onClick={() => void changeAppearance({ theme: theme === 'LIGHT' ? 'DARK' : 'LIGHT' })}>
              <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {theme === 'LIGHT' ? <path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z" /> :
                  <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1" /></>}
              </svg>
            </button>
          </div>
          {backupStore && !saving && (status === 'ready' || (status === 'editing' && !settings)) &&
            <BackupPanel store={backupStore} configured={!!settings} />}
        </header>
        {failed && <p role="alert">{t('saveError')}</p>}
        {status === 'loading' && <p role="status">{t('loading')}</p>}
        {status === 'error' && <p role="alert">{t('loadError')}</p>}
        {status === 'editing' && <LanguageSetup appearance={draft} service={service} saved={settings} onDone={async value => {
          setCard(await cardService.first(value.learningDirection))
          setSettings(value)
          setStatus('ready')
        }} />}
        {settings && status === 'creating' && <CardForm settings={settings} existing={editing}
          service={cardService} onCancel={() => setStatus('ready')}
          onSaved={saved => {
            if (editing) setCards(cards.map(c => c.id === saved.id ? saved : c))
            else { setCard(saved); setPage('learn') }
            setStatus('ready')
          }} />}
        {settings && status === 'ready' && <div>
          {settings.originLanguages.length > 0 && <nav>
            {(['learn', 'library', 'stats'] as const).map(item =>
              <button key={item} disabled={saving} aria-current={page === item ? 'page' : undefined}
                onClick={() => void navigate(item)}>{t(item)}</button>)}
          </nav>}
          {page === 'library' && <Library cards={cards} service={cardService} edit={edit} busy={saving}
            open={id => perform(async () => {
              setCard(await learning.jumpTo(id, settings.learningDirection))
              setPage('learn')
            })}
            remove={id => perform(async () => {
              await cardService.remove(id)
              setCards(cards.filter(c => c.id !== id))
            })} />}
          {page === 'stats' && <Statistics cards={cards} history={history} />}
          {page === 'learn' && <CardPreview settings={settings} card={card} busy={saving}
            onCreate={() => edit()} onEdit={() => setStatus('editing')}
            onSwitch={() => perform(async () => {
              const direction = settings.learningDirection === 'TARGET_TO_ORIGIN' ? 'ORIGIN_TO_TARGET' : 'TARGET_TO_ORIGIN'
              const first = await cardService.first(direction)
              setSettings(await learning.switchDirection(direction))
              setCard(first)
            })}
            onRate={rating => perform(async () => {
              if (card) setCard(await learning.rate(card.id, settings.learningDirection, rating))
            })} />}
        </div>}
      </main>
    </I18nextProvider>
  )
}

interface PreviewProps {
  settings: Settings
  card?: Card
  busy: boolean
  onSwitch: () => Promise<void>
  onRate: (rating: Rating) => Promise<void>
  onCreate: () => void
  onEdit: () => void
}

function CardPreview({ settings, card, onCreate, onEdit, busy, onSwitch, onRate }: PreviewProps) {
  const { t, i18n } = useTranslation()
  const [revealed, setRevealed] = useState(false)
  const target = settings.targetLanguage
  const origin = card?.originSide.language ?? settings.originLanguages[0]
  const reverse = settings.learningDirection === 'ORIGIN_TO_TARGET'
  const side = revealed !== reverse ? card?.originSide : card?.targetSide
  const answers = card && side === card.originSide ? targetWords(card.targetSide.word) : []
  const prompt = reverse ? origin : target
  const answer = reverse ? target : origin
  const visible = revealed ? answer : prompt

  return (
    <section className="example">
      {origin && <>
        <button className="pair secondary" aria-label={t('switchDirection')} disabled={busy}
          onClick={async () => { await onSwitch(); setRevealed(false) }}>
          {t(prompt)} {i18n.dir() === 'rtl' ? '←' : '→'} {t(answer)}　⇄
        </button>
        <div className="stack">
          <button disabled={busy} onClick={() => setRevealed(value => !value)}>
            <span className="meta">
              {t(revealed ? 'translation' : card ? 'card' : 'example')}
              <span aria-label={t(answer)} role="img"><Flag code={answer} /></span>
            </span>
            <strong lang={visible.toLowerCase()} dir="auto" aria-live="polite">
              {side ? [side.article, side.word].filter(Boolean).join(' ') : languages[visible].word}
              {side?.verbForms?.map((form, index) => <span className="verb-line" key={index}>{form}</span>)}
              {answers.length > 1 && (
                <span className="answer-dots" role="img" aria-label={t('answerCount', { count: answers.length })}>
                  {answers.map(word => <span key={word} />)}
                </span>
              )}
            </strong>
            {card?.wordType && <span className="part">{t(card.wordType)}</span>}
            <span className="action">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 14a8 8 0 0 1-14 3l-2-3m0 5v-5h5" />
              </svg>
              {t(revealed ? 'return' : 'flip')}
            </span>
          </button>
        </div>
        {card && revealed && <div className="ratings">
          {t('rate')}
          <div>{ratings.map(rating => <button key={rating} disabled={busy}
            onClick={async () => { await onRate(rating); setRevealed(false) }}>{rating}</button>)}</div>
          <small>{t('wrong')}</small><small>{t('correct')}</small>
        </div>}
      </>}
      <p>{t('target', { name: t(target) })}</p>
      <p>{t('origins', { names: settings.originLanguages.map(code => t(code)).join(', ') || t('none') })}</p>
      <div className="card-actions">
        {origin && <button className="primary" disabled={busy} onClick={onCreate}>+ {t('newCard')}</button>}
        <button className="secondary" disabled={busy} onClick={onEdit}>{t('manage')}</button>
      </div>
    </section>
  )
}
