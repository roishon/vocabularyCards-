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

function createService() {
  const store = new InMemoryRepositories()
  return new SettingsService({
    settings: store.settings,
    transaction: work => work(store),
  })
}

test('Die Beispielkarte zeigt erst das Wort, dann die Übersetzung und wieder das Wort', async () => {
  const service = createService()
  await service.saveLanguages('ES', ['DE'])
  render(<App service={service} />)
  const card = await screen.findByRole('button', { name: /Karte umdrehen/ })
  expect(card.textContent).toContain('la mesa')
  expect(screen.queryByText('der Tisch')).toBeNull()

  fireEvent.click(card)
  expect(card.textContent).toContain('der Tisch')
  fireEvent.click(card)
  expect(card.textContent).toContain('la mesa')
})

test('AK-01: Zielsprache bleibt fest, weitere Übersetzungssprachen sind nachträglich möglich', async () => {
  const service = createService()
  const view = render(<App service={service} />)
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
  render(<App service={service} />)
  await screen.findByText('Zielsprache: Spanisch')
  expect(screen.getByText('Übersetzungen: Deutsch, Hebräisch')).toBeDefined()
  expect(screen.queryByRole('radio')).toBeNull()
})

test('Vor dem Speichern kann die Zielsprache korrigiert werden', async () => {
  const service = createService()
  render(<App service={service} />)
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
  render(<App service={createService()} />)
  await screen.findByText(heading)
  const select = screen.getByRole('combobox') as HTMLSelectElement
  expect(select.selectedOptions[0].textContent).toBe(native)
  expect(document.documentElement.dir).toBe(locale === 'he-IL' ? 'rtl' : 'ltr')
})

test('AK-08: Sprache und Dunkelmodus bleiben erhalten, die Zielsprache bleibt Spanisch', async () => {
  const service = createService()
  await service.saveLanguages('ES', ['HE'])
  const view = render(<App service={service} />)
  await screen.findByText('la mesa')
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'HE' } })
  fireEvent.click(await screen.findByRole('button', { name: 'מצב כהה' }))
  await screen.findByRole('button', { name: 'מצב בהיר' })
  view.unmount()
  render(<App service={service} />)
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
