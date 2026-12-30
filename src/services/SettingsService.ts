import type { Language, Settings } from '../domain/models'
import type { Repositories } from '../storage/repositories'

interface SettingsStore {
  settings: Repositories['settings']
  transaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T>
}

export class SettingsService {
  constructor(private readonly store: SettingsStore) {}

  load(): Promise<Settings | undefined> {
    return this.store.settings.get()
  }

  saveLanguages(target: Language, origins: Language[]): Promise<Settings> {
    // Read and write together so two open tabs cannot replace the first choice.
    return this.store.transaction(async ({ settings }) => {
      const current = await settings.get()
      if (current && current.targetLanguage !== target) {
        throw new Error('Die Zielsprache ist bereits festgelegt.')
      }
      const updated: Settings = {
        uiLanguage: 'DE',
        learningDirection: 'TARGET_TO_ORIGIN',
        theme: 'LIGHT',
        ...current,
        targetLanguage: target,
        originLanguages: [...new Set([...(current?.originLanguages ?? []), ...origins])]
          .filter(language => language !== target),
      }
      await settings.save(updated)
      return updated
    })
  }
}
