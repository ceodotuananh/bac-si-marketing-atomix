import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { AlertTriangle, CalendarDays, CheckCircle2, ChevronDown, HelpCircle, Inbox, Info, Loader2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn, nf } from '@/lib/utils'
import { fmtDate, parseVnDate } from '@/lib/dates'
import { GLOSSARY } from '@/content/glossary'

/* ---------- Button ---------- */
type Variant = 'primary' | 'outline' | 'ghost' | 'danger' | 'gold'
const V: Record<Variant, string> = {
  primary: 'bg-brand text-brand-ink hover:opacity-90',
  outline: 'border border-line-strong bg-card hover:bg-soft',
  ghost: 'hover:bg-soft text-ink',
  danger: 'border border-danger/40 text-danger hover:bg-danger-soft',
  gold: 'bg-gold text-[#142E29] hover:opacity-90',
}
const btn = (v: Variant, sm?: boolean) => cn('inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:opacity-50 whitespace-nowrap', sm ? 'min-h-8 px-2.5 text-[13px]' : 'min-h-10 px-4 text-sm', V[v])
export function Button({ variant = 'primary', sm, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; sm?: boolean }) {
  return <button type="button" className={cn(btn(variant, sm), className)} {...p} />
}
export const LinkButton = ({ to, variant = 'primary', sm, className, children, state }: { to: string; variant?: Variant; sm?: boolean; className?: string; children: ReactNode; state?: unknown }) =>
  <Link to={to} state={state} className={cn(btn(variant, sm), className)}>{children}</Link>
export function IconButton({ label, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type="button" aria-label={label} title={label} className={cn('inline-grid size-9 shrink-0 place-items-center rounded-lg text-mute transition hover:bg-soft hover:text-ink disabled:opacity-40', className)} {...p} />
}

/* ---------- Surface ---------- */
export function Card({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cn('card min-w-0', pad && 'p-4 sm:p-5', className)}>
      {(title || action) && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
const TONES = { neutral: 'bg-soft text-mute', brand: 'bg-brand-soft text-brand', gold: 'bg-gold-soft text-gold-ink', danger: 'bg-danger-soft text-danger' }
export const Badge = ({ tone = 'neutral', children }: { tone?: keyof typeof TONES; children: ReactNode }) =>
  <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium', TONES[tone])}>{children}</span>

export function Progress({ value, label }: { value: number; label: string }) {
  const p = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <div role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-1.5 w-full overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${p}%` }} />
    </div>
  )
}
export function Stat({ label, value, hint, term, to }: { label: string; value: ReactNode; hint?: ReactNode; term?: string; to?: string }) {
  const body = (
    <>
      <div className="flex items-center gap-1 text-[13px] text-mute">{label}{term && <Term k={term} />}</div>
      <div className="mt-1 text-2xl font-semibold leading-tight">{value}</div>
      {hint && <div className="mt-1 text-[13px] text-mute">{hint}</div>}
    </>
  )
  return to ? <Link to={to} className="card block min-w-0 p-4 transition hover:border-line-strong">{body}</Link> : <div className="card min-w-0 p-4">{body}</div>
}
export const Loading = ({ label = 'Đang tải…' }: { label?: string }) =>
  <div role="status" className="grid min-h-[40vh] place-items-center text-mute"><span className="flex items-center gap-2"><Loader2 className="size-5 animate-spin" />{label}</span></div>
export const Empty = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="grid place-items-center gap-2 rounded-xl border border-dashed border-line-strong px-4 py-8 text-center">
    <Inbox className="size-6 text-mute" aria-hidden />
    <p className="font-medium">{title}</p>
    {children && <p className="max-w-md text-sm text-mute">{children}</p>}
    {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
  </div>
)
export const Notice = ({ tone = 'info', children, action }: { tone?: 'info' | 'error'; children: ReactNode; action?: ReactNode }) => (
  <div role={tone === 'error' ? 'alert' : undefined} className={cn('flex flex-wrap items-start gap-3 rounded-xl px-4 py-3 text-sm', tone === 'error' ? 'bg-danger-soft text-danger' : 'bg-soft')}>
    {tone === 'error' ? <AlertTriangle className="mt-0.5 size-4 shrink-0" /> : <Info className="mt-0.5 size-4 shrink-0 text-brand" />}
    <div className="min-w-0 flex-1 basis-56">{children}</div>{action}
  </div>
)

/* ---------- Tooltip thuật ngữ: chạm, rê chuột và bàn phím đều mở được ---------- */
export function Tip({ text, children }: { text: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ x: 0, y: 0, up: true })
  const ref = useRef<HTMLButtonElement>(null)
  const id = useId()
  const show = () => {
    const r = ref.current!.getBoundingClientRect()
    const x = Math.min(Math.max(r.left + r.width / 2, 140), innerWidth - 140)
    setPos({ x, y: r.top > 130 ? r.top - 6 : r.bottom + 6, up: r.top > 130 })
    setOpen(true)
  }
  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    addEventListener('scroll', close, true)
    return () => removeEventListener('scroll', close, true)
  }, [open])
  return (
    <>
      <button ref={ref} type="button" aria-label={children ? undefined : 'Giải thích'} aria-describedby={open ? id : undefined} className="inline-flex items-center align-middle text-mute hover:text-ink"
        onMouseEnter={show} onMouseLeave={() => setOpen(false)} onFocus={show} onBlur={() => setOpen(false)} onClick={(e) => { e.preventDefault(); e.stopPropagation(); show() }}>
        {children ?? <HelpCircle className="size-3.5" />}
      </button>
      {open && (
        <span id={id} role="tooltip" className="pointer-events-none fixed z-[80] w-max max-w-[264px] rounded-lg bg-side px-3 py-2 text-left text-[13px] font-normal leading-snug text-white shadow-lg"
          style={{ left: pos.x, top: pos.y, transform: `translate(-50%, ${pos.up ? '-100%' : '0'})` }}>{text}</span>
      )}
    </>
  )
}
export const Term = ({ k }: { k: string }) => (GLOSSARY[k] ? <Tip text={GLOSSARY[k]} /> : null)

/* ---------- Form ---------- */
export function Field({ label, hint, term, children, className }: { label: string; hint?: string; term?: string; children: (id: string) => ReactNode; className?: string }) {
  const id = useId()
  return (
    <div className={cn('min-w-0', className)}>
      <div className="mb-1 flex items-center gap-1"><label htmlFor={id} className="text-sm font-medium">{label}</label>{term && <Term k={term} />}</div>
      {children(id)}
      {hint && <p className="mt-1 text-[13px] text-mute">{hint}</p>}
    </div>
  )
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cn('control', p.className)} />
/** Tự giãn theo nội dung để không phải cuộn trong ô nhỏ. */
export function Textarea({ rows = 3, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    if (el.scrollHeight) el.style.height = `${el.scrollHeight + 2}px`
  }, [p.value])
  return <textarea ref={ref} rows={rows} {...p} className={cn('control resize-none leading-relaxed', p.className)} />
}
export const Select = ({ options, value, onChange, id, className, ...p }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void; id?: string; className?: string; 'aria-label'?: string }) => (
  <div className={cn('relative', className)}>
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="control appearance-none truncate pr-8" {...p}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-mute" aria-hidden />
  </div>
)
/** Ô ngày luôn hiển thị DD/MM/YYYY, bất kể ngôn ngữ của trình duyệt. */
export function DateInput({ id, value, onChange, ...p }: { id?: string; value: string | null; onChange: (v: string | null) => void; 'aria-label'?: string }) {
  const [text, setText] = useState(value ? fmtDate(value) : '')
  const [bad, setBad] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  useEffect(() => { setText(value ? fmtDate(value) : ''); setBad(false) }, [value])
  const commit = () => {
    if (!text.trim()) { setBad(false); return onChange(null) }
    const iso = parseVnDate(text)
    setBad(!iso)
    if (iso) onChange(iso)
  }
  return (
    <div>
      <div className="relative">
        <input id={id} inputMode="numeric" placeholder="DD/MM/YYYY" value={text} aria-invalid={bad} onChange={(e) => setText(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit() } }} className={cn('control pr-10', bad && 'border-danger')} {...p} />
        <button type="button" aria-label="Mở lịch" className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-mute hover:text-ink" onClick={() => picker.current?.showPicker()}><CalendarDays className="size-4" /></button>
        <input ref={picker} type="date" tabIndex={-1} aria-hidden value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} className="pointer-events-none absolute bottom-0 right-2 size-px opacity-0" />
      </div>
      {bad && <p className="mt-1 text-[13px] text-danger">Ngày chưa hợp lệ, hãy nhập theo dạng DD/MM/YYYY.</p>}
    </div>
  )
}
export function NumberInput({ value, onChange, id, ...p }: { value: number | null; onChange: (v: number | null) => void; id?: string; min?: number; max?: number; placeholder?: string; 'aria-label'?: string }) {
  const [t, setT] = useState(value == null ? '' : String(value))
  useEffect(() => { setT((cur) => (cur !== '' && Number(cur) === value ? cur : value == null ? '' : String(value))) }, [value])
  return (
    <div>
      <input id={id} type="number" inputMode="decimal" className="control" value={t} {...p} onChange={(e) => {
        setT(e.target.value)
        const n = e.target.value === '' ? null : Number(e.target.value)
        if (n === null || Number.isFinite(n)) onChange(n === null ? null : Math.min(p.max ?? Infinity, Math.max(p.min ?? -Infinity, n)))
      }} />
      {value != null && Math.abs(value) >= 1000 && <p className="mt-1 text-[13px] text-mute">{nf(value)}</p>}
    </div>
  )
}
export function Range({ id, value, onChange, min = 1, max = 10, ...p }: { id?: string; value: number | null; onChange: (v: number) => void; min?: number; max?: number; 'aria-label'?: string }) {
  return (
    <div className="flex items-center gap-3">
      <input id={id} type="range" min={min} max={max} value={value ?? Math.round((min + max) / 2)} onChange={(e) => onChange(Number(e.target.value))} className={cn('h-8 w-full accent-(--brand)', value == null && 'opacity-50')} {...p} />
      <output className="w-9 shrink-0 text-right font-semibold">{value ?? '—'}</output>
    </div>
  )
}
export function TagsInput({ id, value, onChange }: { id?: string; value: string[]; onChange: (v: string[]) => void }) {
  const [t, setT] = useState('')
  const add = () => { const n = t.split(',').map((x) => x.trim()).filter((x) => x && !value.includes(x)); if (n.length) onChange([...value, ...n]); setT('') }
  return (
    <div className="control flex flex-wrap items-center gap-1.5 focus-within:border-brand">
      {value.map((x) => (
        <span key={x} className="inline-flex items-center gap-1 rounded-md bg-soft px-2 py-0.5 text-[13px]">{x}
          <button type="button" aria-label={`Bỏ thẻ ${x}`} onClick={() => onChange(value.filter((y) => y !== x))}><X className="size-3" /></button></span>
      ))}
      <input id={id} value={t} onChange={(e) => setT(e.target.value)} onBlur={add} placeholder={value.length ? '' : 'Nhập thẻ rồi nhấn Enter'} className="min-w-24 flex-1 bg-transparent outline-none"
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add() } if (e.key === 'Backspace' && !t) onChange(value.slice(0, -1)) }} />
    </div>
  )
}
export const Check = ({ checked, onChange, children, className }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; className?: string }) => (
  <label className={cn('flex cursor-pointer items-start gap-2.5 py-1', className)}>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-[3px] size-[18px] shrink-0 accent-(--brand)" />
    <span className={cn('min-w-0', checked && 'text-mute')}>{children}</span>
  </label>
)
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="no-print -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cn('-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition', value === t.id ? 'border-brand text-ink' : 'border-transparent text-mute hover:text-ink')}>{t.label}</button>
      ))}
    </div>
  )
}

/* ---------- Dialog (phần tử <dialog> gốc: giữ focus và Esc đúng chuẩn) ---------- */
export function Dialog({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (open && d && !d.open) { d.showModal(); return () => d.close() }
  }, [open])
  if (!open) return null
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} className={cn('m-auto w-[calc(100vw-24px)] rounded-2xl border border-line bg-card p-0 shadow-2xl', wide ? 'max-w-3xl' : 'max-w-lg')}>
      <div className="flex max-h-[calc(100dvh-32px)] flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-line px-5 py-3"><h2 className="font-semibold">{title}</h2><IconButton label="Đóng" onClick={onClose}><X className="size-5" /></IconButton></header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </dialog>
  )
}

/* ---------- Toast & confirm toàn cục ---------- */
type Toast = { id: number; text: string; tone: 'ok' | 'error'; undo?: () => void }
let push: (t: Omit<Toast, 'id'>) => void = () => {}
let ask: (q: { title: string; body: string; ok: string }) => Promise<boolean> = async () => false
export const toast = (text: string, o: { tone?: 'ok' | 'error'; undo?: () => void } = {}) => push({ text, tone: o.tone ?? 'ok', undo: o.undo })
export const confirmDialog = (title: string, body: string, ok = 'Xác nhận') => ask({ title, body, ok })
export function Overlays() {
  const [list, setList] = useState<Toast[]>([])
  const [q, setQ] = useState<{ title: string; body: string; ok: string; done: (v: boolean) => void } | null>(null)
  useEffect(() => {
    push = (t) => { const id = Math.random(); setList((l) => [...l.slice(-2), { ...t, id }]); setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.undo ? 7000 : 4000) }
    ask = (x) => new Promise((done) => setQ({ ...x, done }))
  }, [])
  const end = (v: boolean) => { q?.done(v); setQ(null) }
  return (
    <>
      <div aria-live="polite" className="no-print pointer-events-none fixed inset-x-3 bottom-20 z-[70] grid justify-items-center gap-2 lg:bottom-6">
        {list.map((t) => (
          <div key={t.id} className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-side px-4 py-2.5 text-sm text-white shadow-lg">
            {t.tone === 'ok' ? <CheckCircle2 className="size-4 shrink-0 text-gold" /> : <AlertTriangle className="size-4 shrink-0 text-gold" />}<span>{t.text}</span>
            {t.undo && <button type="button" className="font-semibold text-gold" onClick={() => { t.undo!(); setList((l) => l.filter((x) => x.id !== t.id)) }}>Hoàn tác</button>}
          </div>
        ))}
      </div>
      {q && <Dialog open title={q.title} onClose={() => end(false)} footer={<><Button variant="outline" onClick={() => end(false)}>Huỷ</Button><Button onClick={() => end(true)}>{q.ok}</Button></>}><p>{q.body}</p></Dialog>}
    </>
  )
}

/* ---------- Page ---------- */
export function Page({ title, vi, action, help, children }: { title: string; vi?: string; action?: ReactNode; help?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  useEffect(() => { document.title = `${title} · APEX 365` }, [title])
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold leading-tight sm:text-[26px]">{title}</h1>
          {vi && <p className="mt-1 text-mute">{vi}</p>}
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          {help && <Button variant="ghost" sm aria-expanded={open} onClick={() => setOpen(!open)}><HelpCircle className="size-4" />Cách dùng</Button>}
          {action}
        </div>
      </div>
      {open && help && <div className="rounded-xl border border-line bg-soft px-4 py-3 text-sm leading-relaxed">{help}</div>}
      {children}
    </div>
  )
}
export const Logo = ({ light }: { light?: boolean }) => (
  <span className="inline-flex items-center gap-2.5">
    <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden><rect width="40" height="40" rx="10" fill={light ? '#1d4238' : '#142E29'} /><path d="M7 30 17 14l5 7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M15 30 27 10l7 20" fill="none" stroke="#E8C878" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
    <span className={cn('text-lg font-bold tracking-tight', light && 'text-white')}>APEX <span className={light ? 'text-gold' : 'text-gold-ink'}>365</span></span>
  </span>
)
