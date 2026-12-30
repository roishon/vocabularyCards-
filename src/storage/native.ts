import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'
import { SqliteStore } from './sqlite'

export async function nativeStore() {
  const sqlite = new SQLiteConnection(CapacitorSQLite)
  const db = await sqlite.createConnection('vocabulary', false, 'no-encryption', 1, false)
  await db.open()
  return SqliteStore.open({
    async execute(sql) { await db.execute(sql, false) },
    async run(sql, values) { await db.run(sql, values, false) },
    async rows(sql, values) { return (await db.query(sql, values)).values ?? [] },
    async begin() { await db.beginTransaction() },
    async commit() { await db.commitTransaction() },
    async rollback() { await db.rollbackTransaction() },
  })
}
