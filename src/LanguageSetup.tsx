import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import type { Language, Settings } from './domain/models'
import type { Appearance, SettingsService } from './services/SettingsService'

export const languages = {
  DE: { greeting: 'Hallo!', word: 'der Tisch' },
  EN: { greeting: 'Hello!', word: 'the table' },
  ES: { greeting: '¡Hola!', word: 'la mesa' },
  HE: { greeting: 'שלום!', word: 'שולחן' },
}

export function Flag({ code }: { code: Language }) {
  return (
    <svg aria-hidden="true" className="flag" viewBox="0 0 36 24">
      {code === 'DE' && <>
        <path fill="#171c26" d="M0 0h36v8H0z" />
        <path fill="#e33338" d="M0 8h36v8H0z" />
        <path fill="#ffce39" d="M0 16h36v8H0z" />
      </>}
      {code === 'ES' && <>
        <path fill="#cc253c" d="M0 0h36v24H0z" />
        <path fill="#ffc82e" d="M0 6h36v12H0z" />
        <path fill="#bb3437" d="M8 10h5v4l-2.5 2L8 14zM8 8h5v1H8z" />
      </>}
      {code === 'EN' && <>
        <path stroke="#c73049" strokeWidth="1.85" d="M0 1h36M0 4.7h36M0 8.4h36M0 12h36M0 15.6h36M0 19.3h36M0 23h36" />
        <path fill="#263e80" d="M0 0h16v13H0z" />
        <path stroke="white" strokeDasharray="1 2" d="M1 2h14M2 5h13M1 8h14M2 11h13" />
      </>}
      {code === 'HE' && <>
        <path stroke="#174eba" strokeWidth="3" d="M0 3h36M0 21h36" />
        <path stroke="#174eba" fill="none" d="M18 6l5 9H13zM18 18l5-9H13z" />
      </>}
    </svg>
  )
}

interface Props {
  appearance: Appearance
  saved?: Settings
  service: SettingsService
  onDone: (settings: Settings) => Promise<void>
}

export function LanguageSetup({ appearance, saved, service, onDone }: Props) {
  const { t, i18n } = useTranslation()
  const [target, setTarget] = useState(saved?.targetLanguage)
  const [choosingOrigins, setChoosingOrigins] = useState(Boolean(saved))
  const [origins, setOrigins] = useState<Language[]>(saved?.originLanguages ?? [])
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit() {
    if (!target || saving) return
    if (!choosingOrigins) {
      setChoosingOrigins(true)
      return
    }
    setSaving(true)
    try {
      await onDone(await service.saveLanguages(target, origins, appearance))
    } catch {
      setFailed(true)
      setSaving(false)
    }
  }

  return (
    <section className="setup">
      <div className="eyebrow">
        {saved ? t('manage') : <>{t('step', { step: choosingOrigins ? 2 : 1 })}
          <span className="steps"><i /><i className={choosingOrigins ? 'filled' : ''} /></span>
        </>}
      </div>
      <h2 id="question">{t(choosingOrigins ? 'originQuestion' : 'targetQuestion')}</h2>
      <p className="hint">{t(choosingOrigins ? 'originHint' : 'targetHint')}</p>
      <form onSubmit={event => { event.preventDefault(); void submit() }}>
        <fieldset aria-labelledby="question" disabled={saving}>
          {(Object.keys(languages) as Language[]).map(code => {
            if (choosingOrigins && target === code) return null
            const active = choosingOrigins ? origins.includes(code) : target === code
            return (
              <label key={code} className="choice">
                <Flag code={code} />
                <span>{t(code)}
                  <small dir="auto" lang={code.toLowerCase()}>{languages[code].greeting}</small>
                </span>
                <input type={choosingOrigins ? 'checkbox' : 'radio'} name="language"
                  aria-label={t(code)} checked={active}
                  disabled={saved?.originLanguages.includes(code)}
                  onChange={() => {
                    if (choosingOrigins) {
                      setOrigins(active ? origins.filter(item => item !== code) : [...origins, code])
                    } else {
                      setTarget(code)
                      setOrigins(origins.filter(item => item !== code))
                    }
                  }} />
              </label>
            )
          })}
        </fieldset>
        <p className="notice">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="5" y="10" width="14" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          {choosingOrigins && target ? t(saved ? 'locked' : 'confirm', { name: t(target) }) : t('lock')}
        </p>
        {failed && <p role="alert">{t('saveError')}</p>}
        <div className="controls">
          {choosingOrigins && <button type="button" className="secondary" disabled={saving}
            onClick={() => saved ? onDone(saved) : setChoosingOrigins(false)}>
            {t(saved ? 'cancel' : 'back')}
          </button>}
          <button className="primary" disabled={!target || saving}>
            {t(saving ? 'saving' : choosingOrigins ? 'save' : 'next')}
            <span aria-hidden="true">{i18n.dir() === 'rtl' ? '←' : '→'}</span>
          </button>
        </div>
      </form>
    </section>
  )
}
