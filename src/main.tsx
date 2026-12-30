import { CardService } from './services/CardService'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { IndexedDbRepositories } from './storage/indexedDb'
import { SettingsService } from './services/SettingsService'
import './styles.css'

const store = new IndexedDbRepositories()
const service = new SettingsService(store)
const cardService = new CardService(store.cards, store.progress)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App service={service} cardService={cardService} />
  </StrictMode>,
)
