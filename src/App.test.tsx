import { LearningService } from './services/LearningService'
import { CardService } from './services/CardService'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { InMemoryRepositories } from './storage/inMemory'
import { SettingsService } from './services/SettingsService'

beforeEach(() => {
  localStorage.clear()
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE'])
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function createServices() {
  const store = new InMemoryRepositories()
  const service = new SettingsService(store)
  return { service, cardService: new CardService(store.cards, store.progress), learning: new LearningService(store) }
}

test('Die Beispielkarte zeigt erst das Wort, dann die Übersetzung und wieder das Wort', async () => {
  const { service, cardService, learning } = createServices()
  await service.saveLanguages('ES', ['DE'])
  render(<App service={service} cardService={cardService} learning={learning} />)
  const card = await screen.findByRole('button', { name: /Karte umdrehen/ })
  expect(card.textContent).toContain('la mesa')
  expect(screen.queryByText('der Tisch')).toBeNull()

  fireEvent.click(card)
  expect(card.textContent).toContain('der Tisch')
  fireEvent.click(card)
  expect(card.textContent).toContain('la mesa')
})

test('AK-01: Zielsprache bleibt fest, weitere Übersetzungssprachen sind nachträglich möglich', async () => {
  const { service, cardService, learning } = createServices()
  const view = render(<App service={service} cardService={cardService} learning={learning} />)
  expect((await screen.findAllByRole('radio'))).toHaveLength(4)
  fireEvent.click(screen.getByLabelText('Spanisch'))
  fireEvent.click(screen.getByText('Weiter'))
  expect(screen.queryByLabelText('Spanisch')).toBeNull()
  fireEvent.click(screen.getByLabelText('Deutsch'))
  fireEvent.click(screen.getByText('Speichern'))
  fireEvent.click(await screen.findByText('Sprachen verwalten'))
  expect(screen.queryByRole('radio')).toBeNull()
  fireEvent.click(screen.getByLabelText('Hebräisch'))
  fireEvent.click(screen.getByText('Speichern'))
  await screen.findByText('Übersetzungen: Deutsch, Hebräisch')
  view.unmount()
  render(<App service={service} cardService={cardService} learning={learning} />)
  await screen.findByText('Zielsprache: Spanisch')
  expect(screen.getByText('Übersetzungen: Deutsch, Hebräisch')).toBeDefined()
  expect(screen.queryByRole('radio')).toBeNull()
})

test('Vor dem Speichern kann die Zielsprache korrigiert werden', async () => {
  const { service, cardService, learning } = createServices()
  render(<App service={service} cardService={cardService} learning={learning} />)
  fireEvent.click(await screen.findByLabelText('Deutsch'))
  fireEvent.click(screen.getByText('Weiter'))
  fireEvent.click(screen.getByLabelText('Spanisch'))
  fireEvent.click(screen.getByText('Zurück'))
  fireEvent.click(screen.getByLabelText('Spanisch'))
  fireEvent.click(screen.getByText('Weiter'))
  fireEvent.click(screen.getByLabelText('Deutsch'))
  fireEvent.click(screen.getByText('Speichern'))
  await screen.findByText('Zielsprache: Spanisch')
  expect((await service.load())?.originLanguages).toEqual(['DE'])
})

test.each([
  ['en-GB', 'English', 'Which language do you want to learn?'],
  ['es-MX', 'Español', '¿Qué idioma quieres aprender?'],
  ['he-IL', 'עברית', 'איזו שפה תרצו ללמוד?'],
  ['fr-FR', 'Deutsch', 'Welche Sprache möchtest du lernen?'],
])('Neue Einrichtung erkennt %s', async (locale, native, heading) => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue([locale])
  render(<App {...createServices()} />)
  await screen.findByText(heading)
  const select = screen.getByRole('combobox') as HTMLSelectElement
  expect(select.selectedOptions[0].textContent).toBe(native)
  expect(document.documentElement.dir).toBe(locale === 'he-IL' ? 'rtl' : 'ltr')
})

test('AK-08: Sprache und Dunkelmodus bleiben erhalten, die Zielsprache bleibt Spanisch', async () => {
  const { service, cardService, learning } = createServices()
  await service.saveLanguages('ES', ['HE'])
  const view = render(<App service={service} cardService={cardService} learning={learning} />)
  await screen.findByText('la mesa')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'HE' } })
  fireEvent.click(await screen.findByRole('button', { name: 'מצב כהה' }))
  await screen.findByRole('button', { name: 'מצב בהיר' })
  view.unmount()
  render(<App service={service} cardService={cardService} learning={learning} />)
  const word = await screen.findByText('la mesa')
  expect(word.lang).toBe('es')
  expect(document.documentElement.lang).toBe('he')
  expect(document.documentElement.dir).toBe('rtl')
  expect(document.documentElement.dataset.theme).toBe('DARK')
  fireEvent.click(word)
  expect(screen.getByText('שולחן').lang).toBe('he')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'EN' } })
  await screen.findByText('Target language: Spanish')
  expect(document.documentElement.dir).toBe('ltr')
  expect(await service.load()).toMatchObject({ uiLanguage: 'EN', targetLanguage: 'ES', theme: 'DARK' })
})

test('AK-04: Karte mit Artikeln und optionaler Wortart erstellen und wieder öffnen', async () => {
  const services = createServices()
  await services.service.saveLanguages('ES', ['DE', 'HE'])
  const view = render(<App {...services} />)
  fireEvent.click(await screen.findByText(/Neue Karte/))
  const type = screen.getByLabelText('Wortart') as HTMLSelectElement
  expect(Array.from(type.options, option => option.text)).toEqual([
    'Optional', 'Nomen (Substantiv)', 'Verb', 'Adjektiv', 'Adverb', 'Pronomen',
    'Präposition', 'Konjunktion', 'Artikel', 'Sonstiges',
  ])
  const [targetArticle, originArticle] = screen.getAllByLabelText('Artikel')
  fireEvent.change(targetArticle, { target: { value: 'el' } })
  fireEvent.change(originArticle, { target: { value: 'der' } })
  fireEvent.change(screen.getByLabelText('Zielwort'), { target: { value: ' espejo ' } })
  fireEvent.change(screen.getByLabelText('Übersetzung'), { target: { value: 'Spiegel' } })
  fireEvent.change(type, { target: { value: 'NOUN' } })
  fireEvent.click(screen.getByText('Karte speichern'))
  await screen.findByText('el espejo')
  view.unmount()
  render(<App {...services} />)
  fireEvent.click(await screen.findByText('el espejo'))
  expect(screen.getByText('der Spiegel')).toBeDefined()
  expect(screen.getByText('Nomen (Substantiv)')).toBeDefined()
})

test('AK-09: Übersetzungssprache wechseln und ohne Artikel oder Wortart speichern', async () => {
  const services = createServices()
  await services.service.saveLanguages('ES', ['DE', 'HE'])
  render(<App {...services} />)
  fireEvent.click(await screen.findByText(/Neue Karte/))
  fireEvent.change(screen.getByLabelText('Übersetzungssprache'), { target: { value: 'HE' } })
  fireEvent.change(screen.getByLabelText('Zielwort'), { target: { value: '   ' } })
  fireEvent.change(screen.getByLabelText('Übersetzung'), { target: { value: 'שולחן' } })
  fireEvent.click(screen.getByText('Karte speichern'))
  await screen.findByRole('alert')
  expect(await services.cardService.first('TARGET_TO_ORIGIN')).toBeUndefined()
  fireEvent.change(screen.getByLabelText('Zielwort'), { target: { value: 'mesa' } })
  fireEvent.click(screen.getByText('Karte speichern'))
  fireEvent.click(await screen.findByText('mesa'))
  expect(screen.getByText('שולחן').lang).toBe('he')
  const saved = await services.cardService.first('TARGET_TO_ORIGIN')
  expect(saved?.wordType).toBeUndefined()
  expect(saved?.originSide).toEqual({ word: 'שולחן', language: 'HE' })
})

test('AK-10 und AK-11: Nur Verben haben je drei optionale Eingaben, Reihenfolge bleibt erhalten', async () => {
  const services = createServices()
  await services.service.saveLanguages('ES', ['DE'])
  const view = render(<App {...services} />)
  fireEvent.click(await screen.findByText(/Neue Karte/))
  expect(screen.queryAllByLabelText(/Verbformen/)).toHaveLength(0)
  fireEvent.change(screen.getByLabelText('Wortart'), { target: { value: 'VERB' } })
  expect(screen.getAllByLabelText(/Verbformen/)).toHaveLength(6)
  fireEvent.change(screen.getByLabelText('Zielwort'), { target: { value: 'ir' } })
  fireEvent.change(screen.getByLabelText('Übersetzung'), { target: { value: 'gehen' } })
  for (const [index, form] of ['va','fui','vaya'].entries()) {
    fireEvent.change(screen.getByLabelText('Spanisch · Verbformen ' + (index + 1)), { target: { value: form } })
  }
  fireEvent.click(screen.getByText('Karte speichern'))
  await screen.findByText('vaya')
  view.unmount()
  render(<App {...services} />)
  const button = await screen.findByRole('button', { name: /Karte umdrehen/ })
  expect([...button.querySelectorAll('.verb-line')].map(node => node.textContent)).toEqual(['va','fui','vaya'])
  fireEvent.click(button)
  expect(screen.getByText('gehen')).toBeDefined()
  expect(button.querySelectorAll('.verb-line')).toHaveLength(0)
})

test('AK-02: Duplikat anzeigen, verwerfen, bewusst speichern und beide Sprachen durchsuchen', async () => {
  const services = createServices()
  const settings = await services.service.saveLanguages('ES', ['DE', 'HE'])
  await services.cardService.create(settings, {
    word: 'Mesa', article: '', translation: 'Tisch', translationArticle: '', origin: 'DE',
  })
  render(<App {...services} />)
  expect(await screen.findByRole('img', { name: 'Deutsch' })).toBeDefined()
  for (const action of ['Abbrechen', 'Trotzdem speichern']) {
    fireEvent.click(await screen.findByText(/Neue Karte/))
    fireEvent.change(screen.getByLabelText('Zielwort'), { target: { value: 'mesa' } })
    fireEvent.change(screen.getByLabelText('Übersetzungssprache'), { target: { value: 'HE' } })
    fireEvent.change(screen.getByLabelText('Übersetzung'), { target: { value: 'שולחן' } })
    fireEvent.click(screen.getByText('Karte speichern'))
    expect((await screen.findByRole('alert')).textContent).toContain('Tisch')
    fireEvent.click(screen.getByText(action))
  }
  fireEvent.click(await screen.findByText('Karten'))
  const search = await screen.findByRole('searchbox')
  for (const query of ['Tisch', 'שולחן']) {
    fireEvent.change(search, { target: { value: query } })
    expect(screen.getByText(query)).toBeDefined()
    expect(screen.getAllByText('Bearbeiten')).toHaveLength(1)
  }
  fireEvent.change(search, { target: { value: 'mesa' } })
  expect(screen.getAllByText('Bearbeiten')).toHaveLength(2)
})

test('AK-18: Synonyme zählen nur auf der Übersetzungsseite und bleiben editierbar', async () => {
  const services = createServices()
  await services.service.saveLanguages('ES', ['DE'])
  render(<App {...services} />)
  fireEvent.click(await screen.findByText(/Neue Karte/))
  fireEvent.change(screen.getByLabelText('Zielwort'), { target: { value: 'gracioso' } })
  fireEvent.change(screen.getByLabelText(/Synonyme/), { target: { value: 'cómico / chistoso / CÓMICO / ' } })
  fireEvent.change(screen.getByLabelText('Übersetzung'), { target: { value: 'lustig / witzig' } })
  fireEvent.click(screen.getByText('Karte speichern'))
  const words = 'gracioso / cómico / chistoso'
  await screen.findByText(words)
  expect(screen.queryByLabelText(/gesuchte Zielwörter/)).toBeNull()
  expect(await services.cardService.duplicates('Chistoso')).toHaveLength(1)
  fireEvent.click(screen.getByLabelText('Richtung wechseln'))
  expect((await screen.findByLabelText('3 gesuchte Zielwörter')).children).toHaveLength(3)
  expect(screen.queryByText(words)).toBeNull()
  fireEvent.click(screen.getByText('lustig / witzig'))
  expect(screen.getByText(words)).toBeDefined()
  expect(screen.queryByLabelText(/gesuchte Zielwörter/)).toBeNull()

  fireEvent.click(screen.getByText('Karten'))
  fireEvent.click(await screen.findByText('Bearbeiten'))
  expect(screen.getByDisplayValue('gracioso')).toBeDefined()
  fireEvent.change(screen.getByDisplayValue('cómico / chistoso'), { target: { value: '' } })
  fireEvent.click(screen.getByText('Karte speichern'))
  await screen.findByText('gracioso')
  fireEvent.click(screen.getByText('Lernen'))
  await screen.findByText('lustig / witzig')
  expect(screen.queryByLabelText(/gesuchte Zielwörter/)).toBeNull()
})

test('Vorhandene Zielwörter mit Schrägstrich zählen unabhängig von den Verbformen', async () => {
  const services = createServices()
  const settings = await services.service.saveLanguages('ES', ['DE'])
  await services.cardService.create(settings, {
    word: 'doblar / plegar', article: '', translation: 'falten', translationArticle: '', origin: 'DE',
    wordType: 'VERB', targetForms: ['dobla / pliega', 'dobló / plegó', 'doble / pliegue'],
  })
  render(<App {...services} />)
  fireEvent.click(await screen.findByText('doblar / plegar'))
  expect(screen.getByLabelText('2 gesuchte Zielwörter').children).toHaveLength(2)
})

test('AK-19: Wortanfänge auf beiden Seiten, Synonyme und direkter Sprung zur Lernkarte', async () => {
  const services = createServices()
  const settings = await services.service.saveLanguages('ES', ['DE', 'HE'])
  for (const [word, translation, origin] of [
    ['doblar / plegar', 'falten', 'DE'], ['doler', 'wehtun', 'DE'],
    ['día', 'יום', 'HE'], ['adobe', 'Lehmziegel', 'DE'],
  ] as const) {
    await services.cardService.create(settings, {
      word, translation, origin, article: '', translationArticle: word === 'adobe' ? 'der' : '',
    })
  }
  render(<App {...services} />)
  fireEvent.click(await screen.findByText('Karten'))
  const search = await screen.findByRole('searchbox')
  for (const [value, count] of [['D', 3], ['do', 2], ['dOB', 1], ['oble', 0], ['יו', 1],
    ['DER LEH', 1], ['pleG', 1], ['Fal', 1]] as const) {
    fireEvent.change(search, { target: { value } })
    expect(screen.queryAllByRole('article')).toHaveLength(count)
  }
  fireEvent.click(screen.getByText('falten'))
  const flip = await screen.findByRole('button', { name: /Karte umdrehen/ })
  expect(flip.textContent).toContain('doblar / plegar')
  fireEvent.click(flip)
  fireEvent.click(screen.getByText('4'))
  await screen.findByText('adobe')
  expect(await services.learning.history()).toHaveLength(1)
})
