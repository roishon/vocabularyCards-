import { importSeeds, type SeedCard } from './seed'
import type { Language, Settings } from '../domain/models'
import type { Repositories } from '../storage/repositories'

export type Appearance = Pick<Settings, 'uiLanguage' | 'theme'>

interface SettingsStore {
  settings: Repositories['settings']
  transaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T>
}

export class SettingsService {
  constructor(private readonly store: SettingsStore, private readonly seeds: readonly SeedCard[] = []) {}

  initialize(): Promise<Settings | undefined> {
    return this.store.transaction(async repositories => {
      const { settings } = repositories
      const current = await settings.get()
      if (current) await importSeeds(repositories, current, this.seeds)
      return current
    })
  }

  load(): Promise<Settings | undefined> {
    return this.store.settings.get()
  }

  saveAppearance(change: Partial<Appearance>): Promise<Settings> {
    return this.store.transaction(async ({ settings }) => {
      const current = await settings.get()
      if (!current) throw new Error('Missing settings')
      const updated = {
        ...current,
        uiLanguage: change.uiLanguage ?? current.uiLanguage,
        theme: change.theme ?? current.theme,
      }
      await settings.save(updated)
      return updated
    })
  }

  saveLanguages(target: Language, origins: Language[], initial?: Appearance): Promise<Settings> {
    // Read and write together so two open tabs cannot replace the first choice.
    return this.store.transaction(async repositories => {
      const { settings } = repositories
      const current = await settings.get()
      if (current && current.targetLanguage !== target) {
        throw new Error('Die Zielsprache ist bereits festgelegt.')
      }
      const updated: Settings = {
        uiLanguage: 'DE',
        learningDirection: 'TARGET_TO_ORIGIN',
        theme: 'LIGHT',
        ...initial,
        ...current,
        targetLanguage: target,
        originLanguages: [...new Set([...(current?.originLanguages ?? []), ...origins])]
          .filter(language => language !== target),
      }
      await settings.save(updated)
      await importSeeds(repositories, updated, this.seeds)
      return updated
    })
  }
}
