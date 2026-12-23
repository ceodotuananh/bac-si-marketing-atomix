import type { Tables, TableName } from './types'

/**
 * Hợp đồng lưu trữ. Giao diện và store chỉ biết interface này, nên đổi từ
 * IndexedDB sang Supabase (hoặc backend khác) không phải sửa module nào.
 */
export interface Repository {
  readonly kind: 'local' | 'supabase'
  loadAll(): Promise<{ [T in TableName]: Tables[T][] }>
  upsert<T extends TableName>(table: T, rows: Tables[T][]): Promise<void>
  remove(table: TableName, ids: string[]): Promise<void>
}
