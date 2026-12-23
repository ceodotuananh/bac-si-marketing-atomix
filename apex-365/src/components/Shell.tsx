import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, Bell, Check as CheckIcon, Loader2, LogOut, Menu, Search } from 'lucide-react'
import { NAV, TOOLS } from '@/modules/nav'
import { db, useProfile, useSave, useTable } from '@/data/store'
import { supabase } from '@/data/supabase'
import { ENTITIES, type SearchTable } from '@/data/specs'
import { ARTICLES } from '@/content'
import { cn, matches } from '@/lib/utils'
import { fmtDate, today, weekdayName } from '@/lib/dates'
import { Button, Dialog, Empty, IconButton, Input, Logo, Select } from './ui'

const active = (path: string, to: string) => (to === '/' ? path === '/' : path.startsWith(to))
const LOCAL = !supabase

function NavList({ onGo }: { onGo?: () => void }) {
  return (
    <nav aria-label="Module" className="grid gap-0.5">
      {[...NAV, ...TOOLS].map((n, i) => (
        <NavLink key={n.id} to={n.to} end={n.to === '/'} onClick={onGo}
          className={({ isActive }) => cn('flex min-h-10 items-center gap-3 rounded-lg px-3 py-1.5 text-sm text-white/75 transition hover:bg-white/8 hover:text-white', isActive && 'bg-white/12 font-semibold text-white', i === NAV.length && 'mt-3')}>
          <n.icon className="size-[18px] shrink-0" aria-hidden /><span className="min-w-0"><span className="block truncate leading-tight">{n.label}</span><span className="block truncate text-xs font-normal text-white/60">{n.vi}</span></span>
        </NavLink>
      ))}
    </nav>
  )
}

function SaveBadge() {
  const s = useSave()
  if (s === 'error') return <Button sm variant="danger" onClick={() => void db.flush()} title={db.lastError}><AlertTriangle className="size-4" /><span className="hidden sm:inline">Chưa lưu được.</span> Thử lại</Button>
  return <span role="status" className="hidden items-center gap-1 text-[13px] text-mute sm:flex">{s === 'saving' ? <><Loader2 className="size-3.5 animate-spin" />Đang lưu</> : <><CheckIcon className="size-3.5" />Đã lưu</>}</span>
}

export function Shell({ children }: { children: ReactNode }) {
  const path = useLocation().pathname
  const cur = [...NAV, ...TOOLS].find((n) => active(path, n.to))
  const [menu, setMenu] = useState(false), [find, setFind] = useState(false), [bell, setBell] = useState(false)
  const profile = useProfile()
  const unread = useTable('notifications').filter((n) => !n.read).length
  const t = today()
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind(true) } }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])
  const initial = (profile?.full_name || 'A').trim().split(' ').pop()!.charAt(0).toUpperCase()
  const signOut = async () => { await db.flush(); if (db.save === 'error' && !confirm('Còn dữ liệu chưa lưu. Vẫn đăng xuất?')) return; await supabase!.auth.signOut() }
  const tabs = [NAV[0], NAV[8], NAV[1], NAV[5]]
  return (
    <div className="lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[90] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Tới nội dung chính</a>
      <aside className="no-print sticky top-0 hidden h-dvh flex-col gap-4 overflow-y-auto bg-side p-3 lg:flex">
        <Link to="/" className="px-2 pt-2"><Logo light /></Link>
        <NavList />
        <p className="mt-auto px-3 pb-1 text-xs tracking-wide text-white/60">THINK BEYOND LINEAR.</p>
      </aside>
      <div className="min-w-0">
        <header className="no-print sticky top-0 z-40 border-b border-line bg-bg/95 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-2 px-4 sm:px-6">
            <Link to="/" className="lg:hidden" aria-label="Về Overview"><svg viewBox="0 0 40 40" className="size-8"><rect width="40" height="40" rx="10" fill="#142E29" /><path d="M7 30 17 14l5 7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /><path d="M15 30 27 10l7 20" fill="none" stroke="#E8C878" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg></Link>
            <span className="min-w-0 flex-1 truncate font-semibold">{cur?.label}</span>
            <SaveBadge />
            <Button variant="outline" sm onClick={() => setFind(true)} aria-label="Tìm kiếm toàn hệ thống"><Search className="size-4" /><span className="hidden md:inline">Tìm kiếm <kbd className="ml-1 text-xs text-mute">Ctrl K</kbd></span></Button>
            <span className="hidden text-[13px] text-mute xl:inline">{weekdayName(t)}, {fmtDate(t)}</span>
            <IconButton label={`Thông báo${unread ? `, ${unread} chưa đọc` : ''}`} className="relative" onClick={() => setBell(true)}><Bell className="size-5" />{unread > 0 && <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[11px] font-semibold leading-4 text-[#142E29]">{unread}</span>}</IconButton>
            <Link to="/settings" aria-label="Hồ sơ và cài đặt" className="grid size-8 shrink-0 place-items-center rounded-full bg-side-2 text-sm font-semibold text-white">{initial}</Link>
            {!LOCAL && <IconButton label="Đăng xuất" onClick={() => void signOut()} className="hidden sm:inline-grid"><LogOut className="size-4" /></IconButton>}
          </div>
        </header>
        <main id="main" className="mx-auto max-w-[1240px] px-4 pb-28 pt-5 sm:px-6 lg:pb-12 lg:pt-7">{children}</main>
      </div>
      <nav aria-label="Điều hướng nhanh" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map((n) => <NavLink key={n.id} to={n.to} end={n.to === '/'} className={({ isActive }) => cn('grid min-h-14 place-content-center justify-items-center gap-0.5 text-[11px]', isActive ? 'font-semibold text-brand' : 'text-mute')}><n.icon className="size-5" />{n.label.split(' ')[0]}</NavLink>)}
        <button type="button" aria-expanded={menu} onClick={() => setMenu(true)} className="grid min-h-14 place-content-center justify-items-center gap-0.5 text-[11px] text-mute"><Menu className="size-5" />Tất cả</button>
      </nav>
      <Dialog open={menu} onClose={() => setMenu(false)} title="Tất cả module"><div className="-mx-2 rounded-xl bg-side p-2"><NavList onGo={() => setMenu(false)} /></div>{!LOCAL && <Button variant="outline" className="mt-3 w-full" onClick={() => void signOut()}><LogOut className="size-4" />Đăng xuất</Button>}</Dialog>
      {find && <GlobalSearch close={() => setFind(false)} />}
      {bell && <Bells close={() => setBell(false)} />}
    </div>
  )
}

function Bells({ close }: { close: () => void }) {
  const list = [...useTable('notifications')].sort((a, b) => Number(a.read) - Number(b.read) || (b.due_on ?? '').localeCompare(a.due_on ?? ''))
  const go = useNavigate()
  const unread = list.filter((n) => !n.read)
  return (
    <Dialog open onClose={close} title="Thông báo" footer={unread.length > 0 && <Button variant="outline" onClick={() => unread.forEach((n) => db.update('notifications', n.id, { read: true }))}>Đánh dấu tất cả đã đọc</Button>}>
      {list.length ? <ul className="-mx-2 grid gap-1">{list.map((n) => (
        <li key={n.id}><button type="button" className={cn('w-full rounded-lg px-3 py-2 text-left hover:bg-soft', n.read && 'text-mute')} onClick={() => { db.update('notifications', n.id, { read: true }); close(); go(n.link) }}>
          <span className="flex items-center gap-2 font-medium">{!n.read && <span className="size-2 rounded-full bg-gold" aria-label="Chưa đọc" />}{n.title}</span><span className="block text-sm text-mute">{n.body}{n.due_on && ` · ${fmtDate(n.due_on)}`}</span></button></li>))}</ul>
        : <Empty title="Không có nhắc nhở">Nhắc nhở xuất hiện khi có quyết định, thử nghiệm, milestone hoặc kỳ review đến hạn.</Empty>}
    </Dialog>
  )
}

interface Hit { id: string; module: string; label: string; title: string; href: string; date: string }
function GlobalSearch({ close }: { close: () => void }) {
  const [q, setQ] = useState(''), [mod, setMod] = useState('')
  const go = useNavigate()
  const hits: Hit[] = []
  if (q.trim().length >= 2) {
    if (!mod || mod === 'knowledge') for (const a of ARTICLES) if (matches(q, a.title, a.subtitle, a.summary, a.tags, a.sections.flatMap((s) => s.body)))
      hits.push({ id: a.slug, module: 'knowledge', label: a.group_name, title: `${a.title} – ${a.subtitle}`, href: `/knowledge/${a.slug}`, date: '' })
    for (const t of Object.keys(ENTITIES) as SearchTable[]) {
      const e = ENTITIES[t]
      if (mod && e.module !== mod) continue
      for (const r of db.rows(t)) if ('user_id' in r && r.user_id && matches(q, e.title(r), ...e.text(r))) hits.push({ id: r.id, module: e.module, label: e.label, title: e.title(r), href: e.href(r), date: r.updated_at })
    }
    if (!mod || mod === 'daily') {
      const s = new Map(db.rows('daily_sessions').map((x) => [x.id, x]))
      for (const r of db.rows('daily_reflections')) { const d = s.get(r.session_id); if (d && matches(q, r.main_problem, r.assumption, r.possible_bias, r.principle, r.leverage_idea, r.experiment_idea, r.action, r.asset_created, r.lesson, r.tomorrow_priority, Object.values(d.blocks).map((b) => b.notes))) hits.push({ id: r.id, module: 'daily', label: 'Daily Journal', title: `Nhật ký ${fmtDate(d.session_date)}`, href: `/daily/${d.session_date}`, date: r.updated_at }) }
    }
  }
  // Tiêu đề khớp lên trước, sau đó tới bản ghi mới cập nhật.
  hits.sort((a, b) => Number(matches(q, b.title)) - Number(matches(q, a.title)) || b.date.localeCompare(a.date))
  const pick = (h: Hit) => { close(); go(h.href) }
  return (
    <Dialog open wide onClose={close} title="Tìm kiếm toàn hệ thống">
      <div className="flex flex-wrap gap-2">
        <Input autoFocus type="search" aria-label="Từ khoá" placeholder="Gõ không dấu cũng tìm được, ví dụ: don bay" className="min-w-0 flex-1 basis-60" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) pick(hits[0]) }} />
        <Select aria-label="Lọc theo module" className="w-52" value={mod} onChange={setMod} options={[{ value: '', label: 'Mọi module' }, ...NAV.filter((n) => !['overview', 'evolution', 'reports'].includes(n.id)).map((n) => ({ value: n.id, label: n.label }))]} />
      </div>
      <ul className="-mx-2 mt-3 grid">
        {hits.slice(0, 40).map((h) => <li key={h.label + h.id}><button type="button" onClick={() => pick(h)} className="flex w-full flex-wrap items-baseline justify-between gap-x-4 rounded-lg px-3 py-2 text-left hover:bg-soft"><span className="min-w-0 font-medium">{h.title}</span><span className="text-[13px] text-mute">{h.label}{h.date && `, ${fmtDate(h.date)}`}</span></button></li>)}
      </ul>
      {q.trim().length < 2 ? <p className="px-1 text-sm text-mute">Tìm trong bài lý thuyết, nhật ký, phân tích, quyết định, cơ hội, thử nghiệm, dự án, tài sản và review.</p> : !hits.length && <Empty title="Không tìm thấy kết quả">Thử từ khoá ngắn hơn hoặc chọn "Mọi module".</Empty>}
      {hits.length > 40 && <p className="mt-2 text-sm text-mute">Hiển thị 40 trong {hits.length} kết quả. Gõ thêm từ để thu hẹp.</p>}
    </Dialog>
  )
}
