import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { wordTypes, type Card, type Language, type Settings } from './domain/models'
import type { CardService } from './services/CardService'
import { Flag } from './LanguageSetup'

interface Props {
  settings: Settings
  service: CardService
  onCancel: () => void
  onSaved: (card: Card) => void
}

export function CardForm({ settings, service, onCancel, onSaved }: Props) {
  const { t } = useTranslation()
  const [origin, setOrigin] = useState(settings.originLanguages[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<'requiredWords' | 'saveError'>()

  async function submit(form: HTMLFormElement) {
    if (saving) return
    const data = new FormData(form)
    const word = String(data.get('word')).trim()
    const translation = String(data.get('translation')).trim()
    if (!word || !translation) {
      setError('requiredWords')
      return
    }
    setSaving(true)
    setError(undefined)
    try {
      const card = await service.create(settings, {
        word, translation, origin,
        article: String(data.get('article')),
        translationArticle: String(data.get('translationArticle')),
        wordType: wordTypes.find(type => type === data.get('wordType')),
      })
      onSaved(card)
    } catch {
      setError('saveError')
      setSaving(false)
    }
  }

  return (
    <section className="setup editor">
      <h2>{t('newCard')}</h2>
      <form onSubmit={event => { event.preventDefault(); void submit(event.currentTarget) }}>
        <fieldset disabled={saving}>
          {[settings.targetLanguage, origin].map((language, index) => {
            const target = index === 0
            return (
              <div className="side" key={index}>
                <div className="side-heading">
                  <Flag code={language} />
                  {target ? t(language) :
                    <select aria-label={t('translationLanguage')} value={origin}
                      onChange={event => setOrigin(event.target.value as Language)}>
                      {settings.originLanguages.map(code => <option key={code} value={code}>{t(code)}</option>)}
                    </select>}
                </div>
                <div className="words">
                  <label>{t('article')}
                    <input name={target ? 'article' : 'translationArticle'} placeholder={t('optional')}
                      lang={language.toLowerCase()} dir="auto" />
                  </label>
                  <label>{t(target ? 'word' : 'translation')}
                    <input name={target ? 'word' : 'translation'} required lang={language.toLowerCase()} dir="auto" />
                  </label>
                </div>
              </div>
            )
          })}
          <label>{t('wordType')}
            <select name="wordType" defaultValue="">
              <option value="">{t('optional')}</option>
              {wordTypes.map(type => <option key={type} value={type}>{t(type)}</option>)}
            </select>
          </label>
        </fieldset>
        {error && <p role="alert">{t(error)}</p>}
        <div className="controls">
          <button type="button" className="secondary" disabled={saving} onClick={onCancel}>{t('cancel')}</button>
          <button className="primary" disabled={saving}>{t(saving ? 'saving' : 'saveCard')}</button>
        </div>
      </form>
    </section>
  )
}
