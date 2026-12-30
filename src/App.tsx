import { I18nextProvider, useTranslation } from 'react-i18next'
import { createTranslations, detectLanguage, languageCodes, nativeNames } from './i18n'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { Language, Settings } from './domain/models'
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

export default function App({ service }: { service: SettingsService }) {
  const [draft, setDraft] = useState(initialAppearance)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [settings, setSettings] = useState<Settings>()
  const [status, setStatus] = useState<'loading' | 'editing' | 'ready' | 'error'>('loading')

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

  useEffect(() => {
    let active = true
    service.load().then(saved => {
      if (!active) return
      setSettings(saved)
      setStatus(saved?.originLanguages.length ? 'ready' : 'editing')
    }).catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [service])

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
        </header>
        {failed && <p role="alert">{t('saveError')}</p>}
        {status === 'loading' && <p role="status">{t('loading')}</p>}
        {status === 'error' && <p role="alert">{t('loadError')}</p>}
        {status === 'editing' && <LanguageSetup appearance={draft} service={service} saved={settings} onDone={value => {
          setSettings(value)
          setStatus('ready')
        }} />}
        {status === 'ready' && settings && <Example settings={settings} onEdit={() => setStatus('editing')} />}
      </main>
    </I18nextProvider>
  )
}

function Example({ settings, onEdit }: { settings: Settings; onEdit: () => void }) {
  const { t, i18n } = useTranslation()
  const [revealed, setRevealed] = useState(false)
  const target = settings.targetLanguage
  const origin = settings.originLanguages[0]
  const visible = revealed ? origin : target

  return (
    <section className="example">
      {origin && <>
        <p className="pair">{t(target)} {i18n.dir() === 'rtl' ? '←' : '→'} {t(origin)}</p>
        <div className="stack">
          <button onClick={() => setRevealed(value => !value)}>
            <span className="meta">
              {t(revealed ? 'translation' : 'example')}
              <Flag code={origin} />
            </span>
            <strong lang={visible.toLowerCase()} dir="auto" aria-live="polite">
              {languages[visible].word}
            </strong>
            <span className="action">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 14a8 8 0 0 1-14 3l-2-3m0 5v-5h5" />
              </svg>
              {t(revealed ? 'return' : 'flip')}
            </span>
          </button>
        </div>
      </>}
      <p>{t('target', { name: t(target) })}</p>
      <p>{t('origins', { names: settings.originLanguages.map(code => t(code)).join(', ') || t('none') })}</p>
      <button className="secondary" onClick={onEdit}>{t('manage')}</button>
    </section>
  )
}
