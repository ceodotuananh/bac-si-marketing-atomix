import { useMemo, useSyncExternalStore } from 'react'
import { TABLES, type Tables, type TableName } from './types'
import type { Repository } from './repository'
import { idFor, make, NATURAL_KEY, normalize, stableId } from './defaults'

type Data = { [T in TableName]: Tables[T][] }
export type SaveState = 'saved' | 'saving' | 'error'
const empty = () => Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Data

/**
 * Store trong bộ nhớ + ghi trễ. Thay đổi hiện ngay trên giao diện; bản ghi "bẩn" được
 * upsert theo lô sau 50ms (Local) hoặc 400ms (Supabase), cha trước con sau. Ghi lỗi thì giữ trong hàng đợi để thử lại,
 * không bao giờ bỏ nội dung người dùng đã nhập.
 */
export class Store {
  private data: Data = empty()
  private subs = new Set<() => void>()
  private dirty = new Map<TableName, Set<string>>()
  private gone = new Map<TableName, Set<string>>()
  private timer: ReturnType<typeof setTimeout> | undefined
  private running: Promise<void> | null = null
  private channel: BroadcastChannel | null = null
  private loadedAt = 0
  save: SaveState = 'saved'
  lastError = ''
  repo!: Repository
  userId = ''

  async init(repo: Repository, userId: string) {
    this.reset()
    this.repo = repo
    this.userId = userId
    this.adopt(await repo.loadAll())
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(`apex365:${repo.kind}:${userId}`)
      this.channel.onmessage = (e: MessageEvent<{ up: [TableName, Tables[TableName][]][]; del: [TableName, string[]][] }>) => {
        for (const [t, rows] of e.data.up) for (const r of rows) if (!this.dirty.get(t)?.has(r.id)) this.put(t, r)
        for (const [t, ids] of e.data.del) this.setTable(t, (this.data[t] as Tables[TableName][]).filter((r) => !ids.includes(r.id)))
        this.emit()
      }
    }
  }
  reset() {
    clearTimeout(this.timer)
    this.channel?.close()
    this.channel = null
    this.data = empty(); this.dirty.clear(); this.gone.clear()
    this.save = 'saved'; this.userId = ''
    this.emit()
  }
  private adopt(d: Data) {
    for (const t of TABLES) this.setTable(t, (d[t] as Tables[TableName][]).map((r) => normalize(t, r as never) as Tables[TableName]))
    this.loadedAt = Date.now()
    this.emit()
  }
  /** Tải lại khi quay về tab (đồng bộ thiết bị khác), chỉ khi không còn gì chờ ghi. */
  async refresh(maxAge = 60_000) {
    if (!this.userId || this.pending() || Date.now() - this.loadedAt < maxAge) return
    const uid = this.userId
    const d = await this.repo.loadAll()
    if (uid === this.userId && !this.pending()) this.adopt(d)
  }

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  private emit() { this.subs.forEach((f) => f()) }
  private setTable(t: TableName, rows: Tables[TableName][]) { (this.data as Record<TableName, unknown>)[t] = rows }
  private put(t: TableName, row: Tables[TableName]) {
    const rows = this.data[t] as Tables[TableName][]
    const i = rows.findIndex((r) => r.id === row.id)
    this.setTable(t, i < 0 ? [...rows, row] : rows.with(i, row))
  }
  /** Gồm cả bản ghi trong thùng rác. */
  all = <T extends TableName>(t: T): Tables[T][] => this.data[t] as Tables[T][]
  rows = <T extends TableName>(t: T): Tables[T][] => this.all(t).filter((r) => !r.deleted_at)
  get = <T extends TableName>(t: T, id: string | null | undefined): Tables[T] | undefined => (id ? this.all(t).find((r) => r.id === id && !r.deleted_at) : undefined)

  insert<T extends TableName>(t: T, patch: Partial<Tables[T]>): Tables[T] {
    const row = make(t, this.userId, patch)
    // Khoá tự nhiên có thể đã tồn tại (kể cả trong thùng rác) → hồi sinh thay vì tạo trùng.
    const old = this.all(t).find((r) => r.id === row.id)
    const next = old ? ({ ...old, ...patch, deleted_at: null, updated_at: row.updated_at } as Tables[T]) : row
    this.put(t, next); this.mark(this.dirty, t, next.id); this.touch()
    return next
  }
  update<T extends TableName>(t: T, id: string, patch: Partial<Tables[T]>) {
    const old = this.all(t).find((r) => r.id === id)
    if (!old) return
    this.put(t, { ...old, ...patch, updated_at: new Date().toISOString() } as Tables[T])
    this.mark(this.dirty, t, id); this.touch()
  }
  /** Xoá mềm: chuyển vào thùng rác, khôi phục được trong Cài đặt. */
  trash(t: TableName, id: string) { this.update(t, id, { deleted_at: new Date().toISOString() } as never) }
  restore(t: TableName, id: string) { this.update(t, id, { deleted_at: null } as never) }
  /** Xoá vĩnh viễn, kèm bản ghi con và gỡ tham chiếu để khớp với ON DELETE của database. */
  purge(t: TableName, id: string) {
    for (const [child, col, mode] of REFS[t] ?? []) {
      for (const r of [...this.all(child)] as unknown as Record<string, unknown>[]) {
        if (r[col] !== id) continue
        if (mode === 'cascade') this.purge(child, r.id as string)
        else this.update(child, r.id as string, { [col]: null } as never)
      }
    }
    this.setTable(t, (this.all(t) as Tables[TableName][]).filter((r) => r.id !== id))
    this.dirty.get(t)?.delete(id)
    this.mark(this.gone, t, id); this.touch()
  }

  private mark(m: Map<TableName, Set<string>>, t: TableName, id: string) { if (!m.has(t)) m.set(t, new Set()); m.get(t)!.add(id) }
  pending = () => [...this.dirty.values(), ...this.gone.values()].some((s) => s.size > 0) || this.running !== null
  private touch() {
    this.save = 'saving'; this.emit()
    clearTimeout(this.timer)
    // IndexedDB ghi rất nhanh nên gần như ghi ngay; Supabase gom lại để bớt yêu cầu mạng.
    this.timer = setTimeout(() => void this.flush(), this.repo?.kind === 'local' ? 50 : 400)
  }
  async flush(): Promise<void> {
    clearTimeout(this.timer)
    if (this.running) { await this.running; return this.pending() && this.save !== 'error' ? this.flush() : undefined }
    this.running = this.write()
    await this.running
    this.running = null
    const left = this.pending()
    if (!left) this.save = 'saved'
    this.emit()
    // Máy chủ lỗi thì tự thử lại sau 10 giây, không đợi người dùng sửa tiếp.
    if (left) { clearTimeout(this.timer); this.timer = setTimeout(() => void this.flush(), this.save === 'error' ? 10_000 : 400) }
  }
  private async write() {
    const { repo } = this
    const up: [TableName, Tables[TableName][]][] = [], del: [TableName, string[]][] = []
    let err = ''
    for (const t of TABLES) {
      const ids = this.dirty.get(t)
      if (!ids?.size) continue
      this.dirty.set(t, new Set())
      const rows = (this.all(t) as Tables[TableName][]).filter((r) => ids.has(r.id))
      try { await repo.upsert(t, rows as never) ; up.push([t, rows]) }
      catch (e) {
        err = e instanceof Error ? e.message : String(e)
        ids.forEach((id) => { if (this.all(t).some((r) => r.id === id)) this.mark(this.dirty, t, id) })
      }
    }
    for (const t of [...TABLES].reverse()) {
      const ids = [...(this.gone.get(t) ?? [])]
      if (!ids.length) continue
      this.gone.set(t, new Set())
      try { await repo.remove(t, ids); del.push([t, ids]) }
      catch (e) { err = e instanceof Error ? e.message : String(e); ids.forEach((id) => this.mark(this.gone, t, id)) }
    }
    if (up.length || del.length) this.channel?.postMessage({ up, del })
    if (err) { this.save = 'error'; this.lastError = err; console.warn('[APEX] Chưa lưu được:', err) }
  }

  exportAll() {
    return {
      app: 'apex-365', version: 1, exported_at: new Date().toISOString(), user_id: this.userId,
      tables: Object.fromEntries(TABLES.map((t) => [t, (this.all(t) as Tables[TableName][]).filter((r) => r.user_id)])),
    }
  }
  /** Khôi phục backup. Bản ghi của tài khoản khác được cấp id mới một cách ổn định nên nhập lại không sinh bản trùng. */
  importAll(raw: unknown, mode: 'merge' | 'replace'): number {
    const b = raw as { app?: string; user_id?: string; tables?: Record<string, unknown> }
    if (b?.app !== 'apex-365' || !b.tables || typeof b.tables !== 'object') throw new Error('Tệp không phải bản sao lưu APEX 365.')
    const src: [TableName, Record<string, unknown>[]][] = []
    for (const t of TABLES) {
      const rows = b.tables[t] ?? []
      if (!Array.isArray(rows) || rows.some((r) => !r || typeof r !== 'object' || typeof (r as { id?: unknown }).id !== 'string')) throw new Error(`Dữ liệu bảng ${t} không hợp lệ.`)
      src.push([t, rows as Record<string, unknown>[]])
    }
    const other = b.user_id !== this.userId
    const ids = new Map<string, string>()
    // Duyệt cha trước con nên khoá tự nhiên trỏ tới cha (session_id, decision_id) đã được đổi id.
    const remap = (r: Record<string, unknown>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k !== 'id' && k.endsWith('_id') && typeof v === 'string' && ids.has(v) ? ids.get(v) : v]))
    const next: [TableName, Tables[TableName][]][] = src.map(([t, rows]) => [t, rows.map((r) => {
      const row = remap(r)
      row.user_id = this.userId
      const fixed = t === 'profiles' || t === 'user_settings' || NATURAL_KEY[t]
      const id = fixed ? idFor(t, this.userId, row) : other ? stableId(this.userId, String(r.id)) : String(r.id)
      if (!fixed) ids.set(String(r.id), id)
      else if (t !== 'profiles' && t !== 'user_settings') ids.set(String(r.id), id)
      row.id = id
      return normalize(t, row as never) as Tables[TableName]
    })])
    let n = 0
    for (const [t, rows] of next) {
      const keep = new Set(rows.map((r) => r.id))
      if (mode === 'replace') for (const r of [...this.all(t)] as Tables[TableName][]) if (r.user_id && !keep.has(r.id)) this.purge(t, r.id)
      for (const r of rows) { this.put(t, r); this.gone.get(t)?.delete(r.id); this.mark(this.dirty, t, r.id); n++ }
    }
    this.touch()
    return n
  }
  wipe() {
    for (const t of [...TABLES].reverse()) for (const r of [...this.all(t)] as Tables[TableName][]) if (r.user_id) this.purge(t, r.id)
  }
}

/** Quan hệ con của mỗi bảng, khớp với ON DELETE trong supabase/migrations. */
const REFS: Partial<Record<TableName, [TableName, string, 'cascade' | 'null'][]>> = {
  daily_sessions: [['daily_tasks', 'session_id', 'cascade'], ['daily_reflections', 'session_id', 'cascade']],
  decisions: [['decision_outcomes', 'decision_id', 'cascade']],
  projects: [['project_tasks', 'project_id', 'cascade'], ['assets', 'project_id', 'null'], ['decisions', 'project_id', 'null']],
  thinking_sessions: [['decisions', 'thinking_session_id', 'null'], ['leverage_opportunities', 'thinking_session_id', 'null']],
  leverage_opportunities: [['experiments', 'opportunity_id', 'null'], ['projects', 'opportunity_id', 'null'], ['decisions', 'opportunity_id', 'null']],
  experiments: [['projects', 'experiment_id', 'null']],
  ai_conversations: [['ai_messages', 'conversation_id', 'cascade']],
}

export const db = new Store()
export function useTable<T extends TableName>(t: T): Tables[T][] {
  const all = useSyncExternalStore(db.subscribe, () => db.all(t))
  return useMemo(() => all.filter((r) => !r.deleted_at), [all])
}
export const useSave = () => useSyncExternalStore(db.subscribe, () => db.save)
export const useSettings = () => useTable('user_settings')[0]
export const useProfile = () => useTable('profiles')[0]
