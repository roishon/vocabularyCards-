import { useState } from 'react'

export default function App() {
  const [revealed, setRevealed] = useState(false)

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
      <section aria-label="Beispielkarte">
        <p>Spanisch <span aria-hidden="true">→</span> Deutsch</p>
        <div className="stack">
          <button onClick={() => setRevealed(value => !value)}>
            <span className="meta">
              <span>{revealed ? 'Übersetzung' : 'Beispielkarte'}</span>
              <span role="img" aria-label="Zielsprache der Antwort Deutsch">🇩🇪</span>
            </span>
            <strong lang={revealed ? 'de' : 'es'} aria-live="polite">
              {revealed ? 'der Tisch' : 'la mesa'}
            </strong>
            <span className="action">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10a8 8 0 0 1 14-3l2 3m0-5v5h-5M20 14a8 8 0 0 1-14 3l-2-3m0 5v-5h5" />
              </svg>
              {revealed ? 'Zurück zum Wort' : 'Karte umdrehen'}
            </span>
          </button>
        </div>
      </section>
    </main>
  )
}
