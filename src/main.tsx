import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { IndexedDbRepositories } from './storage/indexedDb'
import { SettingsService } from './services/SettingsService'
import './styles.css'

const service = new SettingsService(new IndexedDbRepositories())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App service={service} />
  </StrictMode>,
)
