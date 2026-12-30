import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'

test('Die Beispielkarte zeigt erst das Wort, dann die Übersetzung und wieder das Wort', () => {
  render(<App />)
  const card = screen.getByRole('button', { name: /Karte umdrehen/ })
  expect(card.textContent).toContain('la mesa')
  expect(screen.queryByText('der Tisch')).toBeNull()

  fireEvent.click(card)
  expect(card.textContent).toContain('der Tisch')
  fireEvent.click(card)
  expect(card.textContent).toContain('la mesa')
})
