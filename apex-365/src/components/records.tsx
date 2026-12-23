import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Archive, ArchiveRestore, Download, Pencil, Plus, Search, SlidersHorizontal, Star, Trash2, X } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { make } from '@/data/defaults'
import { ENTITIES, FIELDS, NOUN, type EntityTable, type FieldSpec, type Opt, type SearchTable } from '@/data/specs'
import type { DecisionOption, Meta, TableName, Tables } from '@/data/types'
import { ARTICLES } from '@/content'
import { cn, exportCsv, matches } from '@/lib/utils'
import { dayOfTs, today } from '@/lib/dates'
import { Button, Card, DateInput, Dialog, Field, IconButton, Input, NumberInput, Range, Select, TagsInput, Textarea, toast } from './ui'

/* ================= Trình soạn thảo bản ghi toàn cục =================
   Mọi module gọi openEditor() với giá trị điền sẵn, nhờ vậy bài học → thử nghiệm →
   cơ hội → dự án → tài sản nối được với nhau mà không phải chuyển trang. */
type Req = { table: EntityTable; id?: string; preset?: Record<string, unknown>; onSaved?: (r: { id: string; title: string }) => void }
let open: (r: Req) => void = () => {}
export const openEditor = <T extends EntityTable>(table: T, o: { id?: string; preset?: Partial<Tables[T]>; onSaved?: (r: Tables[T]) => void } = {}) => open({ table, ...o } as Req)

export function EditorHost() {
  const [req, setReq] = useState<Req | null>(null)
  useEffect(() => { open = setReq }, [])
  return req ? <Editor key={req.table + (req.id ?? 'new')} req={req} close={() => setReq(null)} /> : null
}
function Editor({ req, close }: { req: Req; close: () => void }) {
  const { table, id } = req
  const [v, setV] = useState<Record<string, unknown>>(() => ({ ...(id ? db.get(table, id) : make(table, db.userId, (req.preset ?? {}) as never)) }))
  const [err, setErr] = useState('')
  const save = () => {
    const miss = FIELDS[table].find((f) => f.req && !String(v[f.k] ?? '').trim())
    if (miss) return setErr(`Hãy nhập "${miss.label}".`)
    // Chỉ ghi các trường trong biểu mẫu, tránh đè thay đổi khác diễn ra khi biểu mẫu đang mở.
    const patch = Object.fromEntries(FIELDS[table].map((f) => [f.k, v[f.k]]))
    if (table === 'decisions' && patch.final_choice && v.status === 'open') { patch.status = 'decided'; patch.decided_on ??= today() }
    const row = id ? (db.update(table, id, patch as never), db.get(table, id)!) : db.insert(table, { ...v, ...patch } as never)
    toast(id ? 'Đã lưu thay đổi.' : `Đã tạo ${NOUN[table]}.`)
    close()
    req.onSaved?.(row as { id: string; title: string })
  }
  return (
    <Dialog open wide title={`${id ? 'Sửa' : 'Tạo'} ${NOUN[table]}`} onClose={close} footer={<><Button variant="outline" onClick={close}>Huỷ</Button><Button onClick={save}>{id ? 'Lưu thay đổi' : `Tạo ${NOUN[table]}`}</Button></>}>
      {err && <p role="alert" className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{err}</p>}
      <FormFields fields={FIELDS[table]} value={v} onChange={(k, x) => { setErr(''); setV((o) => ({ ...o, [k]: x })) }} selfId={id} />
    </Dialog>
  )
}
export function FormFields({ fields, value, onChange, selfId }: { fields: FieldSpec[]; value: Record<string, unknown>; onChange: (k: string, v: unknown) => void; selfId?: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => (
        <div key={f.k} className={cn('min-w-0', f.half ? '' : 'sm:col-span-2', f.group && 'contents')}>
          {f.group && <h3 className="mt-2 border-t border-line pt-4 text-sm font-semibold text-mute sm:col-span-2">{f.group}</h3>}
          <div className={cn('min-w-0', f.half ? '' : 'sm:col-span-2')}><FieldControl f={f} v={value[f.k]} set={(x) => onChange(f.k, x)} selfId={selfId} /></div>
        </div>
      ))}
    </div>
  )
}
function FieldControl({ f, v, set, selfId }: { f: FieldSpec; v: unknown; set: (v: unknown) => void; selfId?: string }) {
  return (
    <Field label={f.label + (f.req ? ' *' : '')} hint={f.hint} term={f.term}>
      {(id) => {
        switch (f.t) {
          case 'text': return <Input id={id} value={v as string} onChange={(e) => set(e.target.value)} />
          case 'area': return <Textarea id={id} rows={2} value={v as string} onChange={(e) => set(e.target.value)} />
          case 'num': return <NumberInput id={id} value={v as number | null} onChange={set} min={f.min} max={f.max} />
          case 'date': return <DateInput id={id} value={v as string | null} onChange={set} />
          case 'range': return <Range id={id} value={v as number | null} onChange={set} min={f.min} max={f.max} />
          case 'select': return <Select id={id} value={v as string} onChange={set} options={f.opts!} />
          case 'tags': return <TagsInput id={id} value={v as string[]} onChange={set} />
          case 'multi': return (
            <div id={id} role="group" aria-label={f.label} className="flex flex-wrap gap-2">{f.opts!.map((x) => {
              const on = (v as string[]).includes(x.value)
              return <button key={x.value} type="button" aria-pressed={on} onClick={() => set(on ? (v as string[]).filter((y) => y !== x.value) : [...(v as string[]), x.value])} className={cn('rounded-lg border px-3 py-1.5 text-sm', on ? 'border-brand bg-brand-soft text-brand' : 'border-line-strong')}>{x.label}</button>
            })}</div>)
          case 'article': return <Select id={id} value={(v as string) ?? ''} onChange={(x) => set(x || null)} options={[{ value: '', label: 'Không liên kết' }, ...ARTICLES.map((a) => ({ value: a.slug, label: a.title }))]} />
          case 'ref': return <Select id={id} value={(v as string) ?? ''} onChange={(x) => set(x || null)} options={[{ value: '', label: 'Không liên kết' }, ...db.rows(f.ref!).filter((r) => r.id !== selfId).map((r) => ({ value: r.id, label: ENTITIES[f.ref as SearchTable].title(r as never) }))]} />
          case 'options': return <OptionsEditor id={id} value={v as DecisionOption[]} onChange={set} />
        }
      }}
    </Field>
  )
}
function OptionsEditor({ id, value, onChange }: { id: string; value: DecisionOption[]; onChange: (v: DecisionOption[]) => void }) {
  const set = (i: number, p: Partial<DecisionOption>) => onChange(value.map((o, j) => (j === i ? { ...o, ...p } : o)))
  return (
    <div className="grid gap-2">
      {value.map((o, i) => (
        <div key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-2">
          <div className="flex gap-2 sm:col-span-2"><Input id={i === 0 ? id : undefined} aria-label={`Phương án ${i + 1}`} placeholder={`Phương án ${i + 1}`} value={o.name} onChange={(e) => set(i, { name: e.target.value })} /><IconButton label="Bỏ phương án" onClick={() => onChange(value.filter((_, j) => j !== i))}><X className="size-4" /></IconButton></div>
          <Input aria-label="Được" placeholder="Được gì" value={o.upside} onChange={(e) => set(i, { upside: e.target.value })} /><Input aria-label="Mất" placeholder="Mất gì" value={o.downside} onChange={(e) => set(i, { downside: e.target.value })} />
        </div>
      ))}
      <Button variant="outline" sm className="justify-self-start" onClick={() => onChange([...value, { name: '', upside: '', downside: '' }])}><Plus className="size-4" />Thêm phương án</Button>
    </div>
  )
}

/* ================= Hành động chung trên bản ghi ================= */
export function trashWithUndo(table: TableName, id: string, after?: () => void) {
  db.trash(table, id)
  after?.()
  toast('Đã chuyển vào thùng rác.', { undo: () => db.restore(table, id) })
}
export function RecordActions({ table, row, onEdit, afterTrash }: { table: EntityTable | 'thinking_sessions' | 'knowledge_articles'; row: Meta & { id: string }; onEdit?: () => void; afterTrash?: () => void }) {
  const edit = onEdit ?? (table in FIELDS ? () => openEditor(table as EntityTable, { id: row.id }) : undefined)
  return (
    <span className="no-print inline-flex">
      <IconButton label={row.favorite ? 'Bỏ yêu thích' : 'Yêu thích'} aria-pressed={row.favorite} onClick={() => db.update(table, row.id, { favorite: !row.favorite } as never)}><Star className={cn('size-4', row.favorite && 'fill-gold text-gold-ink')} /></IconButton>
      {edit && <IconButton label="Sửa" onClick={edit}><Pencil className="size-4" /></IconButton>}
      <IconButton label={row.archived ? 'Bỏ lưu trữ' : 'Lưu trữ'} onClick={() => { db.update(table, row.id, { archived: !row.archived } as never); toast(row.archived ? 'Đã đưa trở lại danh sách.' : 'Đã lưu trữ.') }}>{row.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}</IconButton>
      <IconButton label="Xoá" onClick={() => trashWithUndo(table, row.id, afterTrash)}><Trash2 className="size-4" /></IconButton>
    </span>
  )
}
export const Tags = ({ tags }: { tags: string[] }) => (tags.length ? <span className="flex flex-wrap gap-1">{tags.map((t) => <span key={t} className="text-[13px] text-mute">#{t}</span>)}</span> : null)

/* ================= Bộ lọc danh sách ================= */
export function useFilter<R extends Meta & { id: string; created_at: string }>(rows: R[], o: {
  text: (r: R) => unknown[]; status?: { get: (r: R) => string; options: Record<string, string>; label?: string }; date?: (r: R) => string | null; csv: string
}): { list: R[]; bar: ReactNode; active: boolean } {
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [tag, setTag] = useState(''), [fav, setFav] = useState(false), [arc, setArc] = useState(false)
  const [from, setFrom] = useState<string | null>(null), [to, setTo] = useState<string | null>(null), [more, setMore] = useState(false)
  const tags = useMemo(() => [...new Set(rows.flatMap((r) => r.tags))].sort(), [rows])
  const list = rows.filter((r) => {
    const d = (o.date?.(r) ?? null) || dayOfTs(r.created_at)
    return r.archived === arc && (!fav || r.favorite) && (!st || o.status?.get(r) === st) && (!tag || r.tags.includes(tag)) && (!from || d >= from) && (!to || d <= to) && matches(q, ...o.text(r))
  })
  const active = !!(q || st || tag || fav || arc || from || to)
  const bar = (
    <div className="no-print grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 basis-52"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mute" /><Input type="search" aria-label="Tìm trong danh sách" placeholder="Tìm trong danh sách" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" /></div>
        {o.status && <Select aria-label={o.status.label ?? 'Trạng thái'} className="w-44" value={st} onChange={setSt} options={[{ value: '', label: o.status.label ?? 'Mọi trạng thái' }, ...Object.entries(o.status.options).map(([value, label]) => ({ value, label }))]} />}
        <Button variant="outline" aria-expanded={more} onClick={() => setMore(!more)}><SlidersHorizontal className="size-4" />Lọc thêm</Button>
        <Button variant="outline" onClick={() => { exportCsv(`apex365-${o.csv}-${today()}.csv`, list as never, csvCols(list as never)); toast(`Đã xuất ${list.length} dòng ra CSV.`) }} disabled={!list.length}><Download className="size-4" />CSV</Button>
      </div>
      {more && (
        <div className="grid items-end gap-3 rounded-xl border border-line bg-soft p-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Từ ngày">{(id) => <DateInput id={id} value={from} onChange={setFrom} />}</Field><Field label="Đến ngày">{(id) => <DateInput id={id} value={to} onChange={setTo} />}</Field>
          <Field label="Thẻ">{(id) => <Select id={id} value={tag} onChange={setTag} options={[{ value: '', label: 'Mọi thẻ' }, ...tags.map((t) => ({ value: t, label: t }))]} />}</Field>
          <div className="flex flex-wrap gap-2 pb-1"><Button sm variant={fav ? 'primary' : 'outline'} aria-pressed={fav} onClick={() => setFav(!fav)}>Yêu thích</Button><Button sm variant={arc ? 'primary' : 'outline'} aria-pressed={arc} onClick={() => setArc(!arc)}>Đã lưu trữ</Button></div>
        </div>
      )}
      {active && <p className="text-[13px] text-mute">{list.length} kết quả. <button type="button" className="font-medium text-brand" onClick={() => { setQ(''); setSt(''); setTag(''); setFav(false); setArc(false); setFrom(null); setTo(null) }}>Xoá bộ lọc</button></p>}
    </div>
  )
  return { list, bar, active }
}
const HIDE = new Set(['user_id', 'deleted_at'])
export const csvCols = (rows: Record<string, unknown>[]) => Object.keys(rows[0] ?? {}).filter((k) => !HIDE.has(k)).map((k) => ({ key: k, label: k }))

/* ================= Chuỗi liên kết: bài học → thử nghiệm → cơ hội → dự án → tài sản ================= */
export const LinkChip = ({ table, id }: { table: SearchTable; id: string | null }) => {
  const r = useTable(table).find((x) => x.id === id)
  if (!r) return null
  const e = ENTITIES[table]
  return <Link to={e.href(r)} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-sm hover:border-brand"><span className="shrink-0 text-mute">{e.label}</span><span className="truncate font-medium">{e.title(r)}</span></Link>
}
export const ArticleChip = ({ slug }: { slug: string | null }) => {
  const a = ARTICLES.find((x) => x.slug === slug)
  return a ? <Link to={`/knowledge/${a.slug}`} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-sm hover:border-brand"><span className="shrink-0 text-mute">Bài học</span><span className="truncate font-medium">{a.title}</span></Link> : null
}
export const Links = ({ children, title = 'Liên kết', empty }: { children: ReactNode[]; title?: string; empty: string }) => (
  <Card title={title}><div className="flex flex-wrap gap-2">{children}</div>{!children.flat().some(Boolean) && <p className="text-sm text-mute">{empty}</p>}</Card>
)
export const opts = (m: Record<string, string>): Opt[] => Object.entries(m).map(([value, label]) => ({ value, label }))
