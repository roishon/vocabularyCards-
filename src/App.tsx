import { useEffect, useState } from 'react'
import type { Settings } from './domain/models'
import { Flag, languages, LanguageSetup } from './LanguageSetup'
import type { SettingsService } from './services/SettingsService'

export default function App({ service }: { service: SettingsService }) {
  const [settings, setSettings] = useState<Settings>()
  const [status, setStatus] = useState<'loading' | 'editing' | 'ready' | 'error'>('loading')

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
    <main>
      <header>
        <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
          <rect x="3" y="6" width="21" height="26" rx="4" fill="#ffb057" transform="rotate(-12 14 19)" />
          <rect x="12" y="4" width="21" height="26" rx="4" fill="#314fcc" transform="rotate(8 22 17)" />
          <path d="m18 17 3 4 7-7" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <h1>Vokabelkarten</h1>
      </header>
      {status === 'loading' && <p role="status">Sprachen werden geladen …</p>}
      {status === 'error' && <p role="alert">Lokaler Speicher nicht verfügbar. Bitte prüfe die Browsereinstellungen und lade die Seite neu.</p>}
      {status === 'editing' && <LanguageSetup service={service} saved={settings} onDone={value => {
        setSettings(value)
        setStatus('ready')
      }} />}
      {status === 'ready' && settings && <Example settings={settings} onEdit={() => setStatus('editing')} />}
    </main>
  )
}

function Example({ settings, onEdit }: { settings: Settings; onEdit: () => void }) {
  const [revealed, setRevealed] = useState(false)
  const target = settings.targetLanguage
  const origin = settings.originLanguages[0]
  const visible = revealed ? origin : target

  return (
    <section className="example">
      {origin && <>
        <p className="pair">{languages[target].name} → {languages[origin].name}</p>
        <div className="stack">
          <button onClick={() => setRevealed(value => !value)}>
            <span className="meta">
              {revealed ? 'Übersetzung' : 'Beispielkarte'}
              <Flag code={origin} />
            </span>
            <strong lang={visible.toLowerCase()} dir="auto" aria-live="polite">
              {languages[visible].word}
            </strong>
            <span className="action">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 14a8 8 0 0 1-14 3l-2-3m0 5v-5h5" />
              </svg>
              {revealed ? 'Zurück zum Wort' : 'Karte umdrehen'}
            </span>
          </button>
        </div>
      </>}
      <p>Zielsprache: {languages[target].name}</p>
      <p>Übersetzungen: {settings.originLanguages.map(code => languages[code].name).join(', ') || 'Noch keine'}</p>
      <button className="secondary" onClick={onEdit}>Sprachen verwalten</button>
    </section>
  )
}
