import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exportBackup, parseBackup, type Backup, type BackupStore } from './services/backup'

export function BackupPanel({ store, configured }: { store: BackupStore; configured: boolean }) {
  const { t, i18n } = useTranslation()
  const modal = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Backup>()
  const [download, setDownload] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => () => { if (download) URL.revokeObjectURL(download) }, [download])

  async function run(action: () => Promise<void>) {
    setFailed(false)
    setBusy(true)
    try { await action() }
    catch { setFailed(true) }
    finally { setBusy(false) }
  }

  return <>
    <button className="backup-trigger" aria-label={t('backup')} title={t('backup')} onClick={() => modal.current?.showModal()}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
      </svg>
    </button>
    <dialog className="backup" ref={modal} aria-labelledby="backup-title" onClose={() => {
      setBackup(undefined)
      setDownload(undefined)
      setFailed(false)
    }}>
      <div className="backup-heading">
        <h2 id="backup-title">{t('backup')}</h2>
        <button className="secondary" disabled={busy} onClick={() => modal.current?.close()}>{t('close')}</button>
      </div>
      <p>{t('backupHint')}</p>
      <div className="controls">
        {configured && <button className="secondary" disabled={busy} onClick={() => void run(async () => {
          const json = await exportBackup(store)
          setDownload(URL.createObjectURL(new Blob([json], { type: 'application/json' })))
        })}>{t('exportBackup')}</button>}
        <input type="file" accept=".json,application/json" hidden ref={fileInput} onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          setBackup(undefined)
          void run(async () => setBackup(parseBackup(await file.text())))
        }} />
        <button className="secondary" disabled={busy} onClick={() => fileInput.current?.click()}>{t('chooseBackup')}</button>
      </div>
      {download && <a className="download" href={download}
        download={`vokabelkarten-${new Date().toISOString().slice(0, 10)}.json`}>{t('downloadBackup')}</a>}
      {busy && <p role="status">{t('saving')}</p>}
      {failed && <p role="alert">{t('backupError')}</p>}
      {backup && <div className="warning">
        <strong>{t('backupSummary', { cards: backup.cards.length, reviews: backup.reviews.length })}</strong>
        <p>{backup.savedAt.toLocaleString(i18n.language)} · {t(backup.settings.targetLanguage)}</p>
        <p>{t('replaceWarning')}</p>
        <div className="controls">
          <button className="secondary" disabled={busy} onClick={() => setBackup(undefined)}>{t('cancel')}</button>
          <button className="primary" disabled={busy} onClick={() => void run(async () => {
            await store.replaceAll(backup)
            window.location.reload()
          })}>{t('restoreBackup')}</button>
        </div>
      </div>}
    </dialog>
  </>
}
