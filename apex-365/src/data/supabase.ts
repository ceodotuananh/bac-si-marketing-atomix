import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Repository } from './repository'
import { TABLES, type Tables, type TableName } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
/** null = chưa cấu hình → ứng dụng chạy chế độ local. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

const PAGE = 1000
export class SupabaseRepository implements Repository {
  readonly kind = 'supabase' as const
  constructor(private sb: SupabaseClient) {}
  async loadAll() {
    const load = async (t: TableName) => {
      const out: unknown[] = []
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await this.sb.from(t).select('*').order('id').range(from, from + PAGE - 1)
        if (error) throw new Error(`${t}: ${error.message}`)
        out.push(...data)
        if (data.length < PAGE) return out
      }
    }
    const rows = await Promise.all(TABLES.map(load))
    return Object.fromEntries(TABLES.map((t, i) => [t, rows[i]])) as { [T in TableName]: Tables[T][] }
  }
  async upsert<T extends TableName>(table: T, rows: Tables[T][]) {
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await this.sb.from(table).upsert(rows.slice(i, i + 200) as never)
      if (error) throw new Error(`${table}: ${error.message}`)
    }
  }
  async remove(table: TableName, ids: string[]) {
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await this.sb.from(table).delete().in('id', ids.slice(i, i + 100))
      if (error) throw new Error(`${table}: ${error.message}`)
    }
  }
}
