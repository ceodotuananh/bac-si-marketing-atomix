import { openDB, type IDBPDatabase } from 'idb'
import type { Repository } from './repository'
import { TABLES, type Tables, type TableName } from './types'

export const LOCAL_USER = '00000000-0000-4000-8000-000000000001'

export class LocalRepository implements Repository {
  readonly kind = 'local' as const
  private db: Promise<IDBPDatabase>
  constructor(name = 'apex365') {
    this.db = openDB(name, 1, {
      upgrade(db) { for (const t of TABLES) if (!db.objectStoreNames.contains(t)) db.createObjectStore(t, { keyPath: 'id' }) },
    })
  }
  async loadAll() {
    const db = await this.db
    const tx = db.transaction(TABLES, 'readonly')
    const rows = await Promise.all(TABLES.map((t) => tx.objectStore(t).getAll()))
    return Object.fromEntries(TABLES.map((t, i) => [t, rows[i]])) as { [T in TableName]: Tables[T][] }
  }
  async upsert<T extends TableName>(table: T, rows: Tables[T][]) {
    const tx = (await this.db).transaction(table, 'readwrite')
    await Promise.all([...rows.map((r) => tx.store.put(r)), tx.done])
  }
  async remove(table: TableName, ids: string[]) {
    const tx = (await this.db).transaction(table, 'readwrite')
    await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done])
  }
}
