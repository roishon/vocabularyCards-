import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { wordTypes, type Card, type Language, type Settings } from './domain/models'
import { phrase, targetWords, type CardService } from './services/CardService'
import { Flag } from './LanguageSetup'

interface Props {
  existing?: Card
  settings: Settings
  service: CardService
  onCancel: () => void
  onSaved: (card: Card) => void
}

export function CardForm({ existing, settings, service, onCancel, onSaved }: Props) {
  const { t } = useTranslation()
  const [mainWord, ...synonyms] = targetWords(existing?.targetSide.word ?? '')
  const [origin, setOrigin] = useState(existing?.originSide.language ?? settings.originLanguages[0])
  const [verb, setVerb] = useState(existing?.wordType === 'VERB')
  const [duplicates, setDuplicates] = useState<Card[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<'requiredWords' | 'saveError'>()

  async function submit(form: HTMLFormElement) {
    if (saving) return
    const data = new FormData(form)
    const primary = String(data.get('word'))
    const word = targetWords([primary, data.get('synonyms')].join(' / ')).join(' / ')
    const translation = String(data.get('translation')).trim()
    if (!targetWords(primary).length || !translation) {
      setError('requiredWords')
      return
    }
    setSaving(true)
    setError(undefined)
    try {
      if (!duplicates.length && existing?.targetSide.word !== word) {
        const matches = await service.duplicates(word, existing?.id)
        if (matches.length) {
          setDuplicates(matches)
          setSaving(false)
          return
        }
      }
      const card = await service.create(settings, {
        word, translation, origin,
        targetForms: data.getAll('targetForms').map(String),
        originForms: data.getAll('originForms').map(String),
        article: String(data.get('article')),
        translationArticle: String(data.get('translationArticle')),
        wordType: wordTypes.find(type => type === data.get('wordType')),
      }, existing)
      onSaved(card)
    } catch {
      setError('saveError')
      setSaving(false)
    }
  }

  return (
    <section className="setup editor">
      <h2>{t(existing ? 'edit' : 'newCard')}</h2>
      <form onChange={() => setDuplicates([])} onSubmit={event => { event.preventDefault(); void submit(event.currentTarget) }}>
        <fieldset disabled={saving}>
          {[settings.targetLanguage, origin].map((language, index) => {
            const target = index === 0
            const side = target ? existing?.targetSide : existing?.originSide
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
                    <input defaultValue={side?.article} name={target ? 'article' : 'translationArticle'} placeholder={t('optional')}
                      lang={language.toLowerCase()} dir="auto" />
                  </label>
                  <label>{t(target ? 'word' : 'translation')}
                    <input defaultValue={target ? mainWord : side?.word} name={target ? 'word' : 'translation'} required lang={language.toLowerCase()} dir="auto" />
                  </label>
                </div>
                {target && <label className="synonyms">{t('synonyms')}
                  <input name="synonyms" defaultValue={synonyms.join(' / ')} placeholder={t('optional')}
                    lang={language.toLowerCase()} dir="auto" />
                </label>}
                {verb && <div className="forms">
                  {t('forms')} · {t('optional')}
                  {[0, 1, 2].map(n => <input key={n} name={target ? 'targetForms' : 'originForms'}
                    defaultValue={side?.verbForms?.[n]} aria-label={t(language) + ' · ' + t('forms') + ' ' + (n + 1)}
                    lang={language.toLowerCase()} dir="auto" />)}
                </div>}
              </div>
            )
          })}
          <label>{t('wordType')}
            <select name="wordType" defaultValue={existing?.wordType ?? ""} onChange={event => setVerb(event.target.value === "VERB")}>
              <option value="">{t('optional')}</option>
              {wordTypes.map(type => <option key={type} value={type}>{t(type)}</option>)}
            </select>
          </label>
        </fieldset>
        {duplicates.length > 0 && <div className="warning" role="alert">
          {t('duplicate')}
          {duplicates.map(card => <div key={card.id}><bdi>{phrase(card.targetSide)}</bdi> · <bdi>{phrase(card.originSide)}</bdi> · {t(card.originSide.language)}</div>)}
        </div>}
        {error && <p role="alert">{t(error)}</p>}
        <div className="controls">
          <button type="button" className="secondary" disabled={saving} onClick={onCancel}>{t('cancel')}</button>
          <button className="primary" disabled={saving}>{t(saving ? 'saving' : duplicates.length ? 'keep' : 'saveCard')}</button>
        </div>
      </form>
    </section>
  )
}
