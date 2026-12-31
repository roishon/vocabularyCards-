import type { SeedCard } from './services/seed'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import App from './App'
import { IndexedDbRepositories } from './storage/indexedDb'
import { SettingsService } from './services/SettingsService'
import { CardService } from './services/CardService'
import { LearningService } from './services/LearningService'
import { createTranslations, detectLanguage } from './i18n'
import './styles.css'

const root = createRoot(document.getElementById('root')!)
async function start() {
  const native = Capacitor.isNativePlatform()
  const [store, { default: spanishGerman }] = await Promise.all([
    native ? import('./storage/native').then(module => module.nativeStore()) : new IndexedDbRepositories(),
    import('./data/spanish-german.json'),
  ])
  root.render(
    <StrictMode>
      <App backupStore={store instanceof IndexedDbRepositories ? store : undefined} service={new SettingsService(store, spanishGerman as SeedCard[])} cardService={new CardService(store.cards, store.progress)}
        learning={new LearningService(store)} />
    </StrictMode>,
  )
  if (!native && import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(error => console.error('Offline cache', error))
  }
}

start().catch(error => {
  console.error(error)
  const i18n = createTranslations(detectLanguage(navigator.languages))
  root.render(<p role="alert" dir={i18n.dir()}>{i18n.t('loadError')}</p>)
})
