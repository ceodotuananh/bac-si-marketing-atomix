import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, FlaskConical, Layers, Pause, Play, Plus, Radar, X } from 'lucide-react'
import { db, useSettings, useTable } from '@/data/store'
import { ensureSession, useArticles, useDay, useProgram } from '@/data/hooks'
import { BLOCKS, type BlockId, type BlockState, type DailyReflection } from '@/data/types'
import { emptyBlocks } from '@/data/defaults'
import { BLOCK_META } from '@/content/program'
import { blocksDone, completion, isPractice, periodCompletion, sessionSeconds, streak } from '@/lib/metrics'
import { cn, mins, pct } from '@/lib/utils'
import { addDays, diffDays, fmtDate, periodOf, today, weekdayName } from '@/lib/dates'
import { Button, Card, Check, DateInput, Empty, Field, IconButton, Input, LinkButton, Notice, Page, Progress, Stat, Tabs, Textarea, toast } from '@/components/ui'
import { openEditor } from '@/components/records'

const JOURNAL: { k: Exclude<keyof DailyReflection, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at' | 'session_id'>; label: string; hint?: string; to?: 'leverage_opportunities' | 'experiments' | 'assets' }[] = [
  { k: 'main_problem', label: 'Vấn đề quan trọng nhất hôm nay' }, { k: 'assumption', label: 'Giả định cần kiểm chứng' }, { k: 'possible_bias', label: 'Thiên kiến có thể mắc phải' },
  { k: 'principle', label: 'Nguyên lý đã học' }, { k: 'leverage_idea', label: 'Cơ hội đòn bẩy', to: 'leverage_opportunities' }, { k: 'experiment_idea', label: 'Thử nghiệm', to: 'experiments' },
  { k: 'action', label: 'Hành động' }, { k: 'asset_created', label: 'Tài sản được tạo', to: 'assets' }, { k: 'lesson', label: 'Bài học' }, { k: 'tomorrow_priority', label: 'Ưu tiên ngày mai' },
]
const TO = { leverage_opportunities: ['Đưa vào Radar', Radar], experiments: ['Tạo thử nghiệm', FlaskConical], assets: ['Lưu tài sản', Layers] } as const
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function Daily() {
  const { date } = useParams()
  const iso = date ?? today()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return <Empty title="Ngày không hợp lệ" action={<LinkButton to="/daily">Về hôm nay</LinkButton>} />
  return <Day key={iso} iso={iso} />
}
function Day({ iso }: { iso: string }) {
  const go = useNavigate(), t = today(), settings = useSettings()
  const { session, reflection, tasks } = useDay(iso)
  const all = useTable('daily_sessions'), refl = useTable('daily_reflections')
  const prog = useProgram(iso), arts = useArticles()
  const slug = session?.article_slug ?? prog?.articleSlug ?? null
  const article = arts.find((a) => a.slug === slug)
  const [tab, setTab] = useState<'session' | 'journal'>('session')
  const [open, setOpen] = useState<BlockId>(() => BLOCKS.find((b) => !session?.blocks[b]?.done) ?? 'learn')
  const [run, setRun] = useState<BlockId | null>(null)
  const [, tick] = useState(0)
  const at = useRef(0)
  const blocks = session?.blocks ?? emptyBlocks()

  const setBlock = (b: BlockId, p: Partial<BlockState>) => {
    const s = ensureSession(iso, slug)
    const cur = db.get('daily_sessions', s.id)!
    db.update('daily_sessions', s.id, { blocks: { ...cur.blocks, [b]: { ...cur.blocks[b], ...p } } })
  }
  /** Cộng phần thời gian đã trôi theo đồng hồ thật nên vẫn đúng khi tab bị trình duyệt làm chậm. */
  const bank = (b: BlockId) => {
    const d = Math.floor((Date.now() - at.current) / 1000)
    if (d <= 0) return
    at.current += d * 1000
    const cur = db.rows('daily_sessions').find((s) => s.session_date === iso)?.blocks[b].seconds ?? 0
    const goal = BLOCK_META[b].minutes * 60
    setBlock(b, { seconds: cur + d })
    if (cur < goal && cur + d >= goal) toast(`Đã đủ ${BLOCK_META[b].minutes} phút ${BLOCK_META[b].name}. Bạn có thể chuyển phần khi sẵn sàng.`)
  }
  useEffect(() => {
    if (!run) return
    at.current = Date.now()
    let n = 0
    const i = setInterval(() => { tick((x) => x + 1); if (++n % 10 === 0) bank(run) }, 1000)
    const hide = () => { if (document.visibilityState === 'hidden') bank(run) }
    document.addEventListener('visibilitychange', hide)
    return () => { clearInterval(i); document.removeEventListener('visibilitychange', hide); bank(run) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run])
  const finish = (b: BlockId) => {
    if (run === b) setRun(null)
    const done = !blocks[b].done
    setBlock(b, { done })
    if (done) { const next = BLOCKS.find((x) => x !== b && !blocks[x].done); if (next) setOpen(next); else toast('Hoàn thành phiên hôm nay.') }
  }
  const setJ = (k: string, v: string) => {
    const s = ensureSession(iso, slug)
    const r = db.rows('daily_reflections').find((x) => x.session_id === s.id) ?? db.insert('daily_reflections', { session_id: s.id })
    db.update('daily_reflections', r.id, { [k]: v })
  }
  const convert = (j: (typeof JOURNAL)[number]) => {
    const v = reflection?.[j.k] ?? '', title = v.split(/[.\n]/)[0].slice(0, 90)
    if (j.to === 'experiments') openEditor('experiments', { preset: { title, hypothesis: v, article_slug: slug } })
    else if (j.to === 'assets') openEditor('assets', { preset: { title, description: v, created_on: iso } })
    else openEditor('leverage_opportunities', { preset: { title, description: v, article_slug: slug } })
  }
  if (iso > t) return <Empty title={`${fmtDate(iso)} chưa tới`} action={<LinkButton to="/daily">Về hôm nay</LinkButton>}>Phiên của ngày này sẽ mở khi đến ngày.</Empty>

  const wk = periodOf('week', t), mo = periodOf('month', t), start = settings?.program_start_date
  const practice = all.filter(isPractice), last = practice.map((s) => s.session_date).filter((d) => d < t).sort().at(-1)
  const gap = last ? diffDays(t, last) - 1 : 0
  const prev = all.filter((s) => s.session_date < iso).sort((a, b) => b.session_date.localeCompare(a.session_date))[0]
  const prio = refl.find((r) => r.session_id === prev?.id)?.tomorrow_priority
  const shift = (n: number) => { const d = addDays(iso, n); go(d === t ? '/daily' : `/daily/${d}`) }
  return (
    <Page title="Daily Upgrade" vi="60 phút cho sáu bước. Làm được phần nào ghi nhận phần đó."
      help="Mỗi phần có mục tiêu, hướng dẫn, checklist và ô ghi. Đồng hồ là tuỳ chọn. Nội dung tự lưu. Chuỗi thực hành cho phép nghỉ một ngày; nghỉ lâu hơn thì bạn bắt đầu chuỗi mới, còn tổng số ngày đã tập luôn được giữ. Bạn có thể mở lại ngày cũ để ghi bù."
      action={<div className="flex items-center gap-1"><IconButton label="Ngày trước" onClick={() => shift(-1)}><ChevronLeft className="size-5" /></IconButton><div className="w-40"><DateInput aria-label="Chọn ngày" value={iso} onChange={(d) => d && go(d === t ? '/daily' : `/daily/${d}`)} /></div><IconButton label="Ngày sau" disabled={iso >= t} onClick={() => shift(1)}><ChevronRight className="size-5" /></IconButton></div>}>
      {iso === t && gap >= 2 && !isPractice(session ?? { blocks: emptyBlocks() } as never) && <Resume gap={gap} />}
      <div className="grid gap-4 lg:grid-cols-[1.3fr_2fr]">
        <Card><p className="text-sm text-mute">{weekdayName(iso)}, {fmtDate(iso)}{prog && `, ngày ${prog.day}/365`}</p><p className="mb-2 mt-1 text-2xl font-semibold">{blocksDone(session)}/6 phần<span className="ml-2 text-base font-normal text-mute">{session ? mins(sessionSeconds(session)) : '0 phút'}</span></p><Progress value={completion(session)} label="Tiến độ hôm nay" />{prio && <p className="mt-3 text-sm"><span className="text-mute">Ưu tiên bạn đã chọn hôm trước: </span>{prio}</p>}</Card>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat label="Chuỗi" term="Streak" value={`${streak(all, t)} ngày`} /><Stat label="Đã thực hành" value={`${practice.length} ngày`} hint={mins(all.reduce((n, s) => n + sessionSeconds(s), 0))} /><Stat label="Tuần này" value={pct(periodCompletion(all, wk.start, wk.end, t, start))} /><Stat label="Tháng này" value={pct(periodCompletion(all, mo.start, mo.end, t, start))} /></div>
      </div>
      <Tabs label="Phần của ngày" value={tab} onChange={setTab} tabs={[{ id: 'session', label: 'Phiên 60 phút' }, { id: 'journal', label: 'Daily Journal' }]} />
      {tab === 'session' ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <ol className="grid content-start gap-3">{BLOCKS.map((b) => {
            const m = BLOCK_META[b], s = blocks[b], on = open === b
            const sec = s.seconds + (run === b ? Math.max(0, Math.floor((Date.now() - at.current) / 1000)) : 0)
            return <li key={b} className={cn('card', on && 'border-brand')}>
              <button type="button" aria-expanded={on} onClick={() => setOpen(b)} className="flex w-full items-center gap-3 p-4 text-left">
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg text-sm font-semibold', s.done ? 'bg-brand text-white' : 'bg-soft')}>{s.done ? '✓' : `${m.minutes}′`}</span>
                <span className="min-w-0 flex-1"><span className="font-semibold">{m.name}</span> <span className="text-mute">{m.vi}</span><span className="block text-sm text-mute">{m.goal}</span></span>{sec > 0 && <span className="text-sm text-mute">{clock(sec)}</span>}
              </button>
              {on && <div className="grid gap-4 border-t border-line p-4">
                <p className="max-w-[68ch]">{m.guide}</p>
                {b === 'learn' && article && <Link to={`/knowledge/${article.slug}`} className="rounded-xl bg-soft p-3 hover:text-brand"><span className="block text-[13px] text-mute">Bài hôm nay</span><span className="font-semibold">{article.title}</span> <span className="text-mute">{article.subtitle}</span></Link>}
                {b === 'execute' && prog && <p className="rounded-xl bg-soft p-3"><span className="block text-[13px] text-mute">Gợi ý từ tháng {prog.month.month}, tuần {prog.week + 1}</span>{prog.action}</p>}
                <div>{m.checks.map((c, i) => <Check key={c} checked={!!s.checks[i]} onChange={(v) => setBlock(b, { checks: m.checks.map((_, j) => (j === i ? v : !!s.checks[j])) })}>{c}</Check>)}</div>
                <Textarea aria-label={`Ghi chú ${m.name}`} placeholder={m.placeholder} value={s.notes} onChange={(e) => setBlock(b, { notes: e.target.value })} />
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" onClick={() => setRun(run === b ? null : b)}>{run === b ? <><Pause className="size-4" />Tạm dừng {clock(sec)}</> : <><Play className="size-4" />{sec ? `Tiếp tục ${clock(sec)}` : `Bật đồng hồ ${m.minutes} phút`}</>}</Button>
                  <Button variant={s.done ? 'outline' : 'primary'} onClick={() => finish(b)}>{s.done ? 'Mở lại phần này' : 'Xong phần này'}</Button>
                  {b === 'think' && <LinkButton variant="ghost" to="/thinking">Phân tích sâu trong Thinking OS</LinkButton>}
                  {b === 'reflect' && <Button variant="ghost" onClick={() => setTab('journal')}>Mở Daily Journal</Button>}
                </div>
              </div>}
            </li>
          })}</ol>
          <DayTasks iso={iso} slug={slug} tasks={tasks} />
        </div>
      ) : (
        <Card><div className="grid gap-4 md:grid-cols-2">{JOURNAL.map((j, i) => {
          const v = reflection?.[j.k] ?? '', c = j.to && TO[j.to], Icon = c?.[1]
          return <div key={j.k}><Field label={`${i + 1}. ${j.label}`}>{(id) => <Textarea id={id} rows={2} value={v} onChange={(e) => setJ(j.k, e.target.value)} />}</Field>{c && Icon && v.trim() && <Button sm variant="outline" className="mt-1.5" onClick={() => convert(j)}><Icon className="size-4" />{c[0]}</Button>}</div>
        })}</div></Card>
      )}
    </Page>
  )
}
export function DayTasks({ iso, slug, tasks }: { iso: string; slug: string | null; tasks: ReturnType<typeof useDay>['tasks'] }) {
  const [v, setV] = useState('')
  const add = () => { if (!v.trim()) return; const s = ensureSession(iso, slug); db.insert('daily_tasks', { session_id: s.id, title: v.trim(), position: tasks.length }); setV('') }
  return (
    <Card title="Việc của ngày" className="self-start">
      {tasks.map((k) => <div key={k.id} className="flex items-start gap-1"><Check className="flex-1" checked={k.done} onChange={(done) => db.update('daily_tasks', k.id, { done })}>{k.title}</Check><IconButton label={`Xoá ${k.title}`} onClick={() => { db.trash('daily_tasks', k.id); toast('Đã xoá việc.', { undo: () => db.restore('daily_tasks', k.id) }) }}><X className="size-4" /></IconButton></div>)}
      {!tasks.length && <p className="text-sm text-mute">Chọn tối đa ba việc tạo khác biệt lớn nhất.</p>}
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add() }}><Input aria-label="Việc mới" placeholder="Thêm việc" value={v} onChange={(e) => setV(e.target.value)} /><Button type="submit" variant="outline" aria-label="Thêm việc"><Plus className="size-4" /></Button></form>
    </Card>
  )
}
/** Sau khi nghỉ: tiếp tục đúng lịch, hoặc dời chương trình để học tiếp từ chỗ đã dừng. */
function Resume({ gap }: { gap: number }) {
  const s = useSettings()
  const old = s?.program_start_date
  if (!old) return null
  const move = () => { db.update('user_settings', s.id, { program_start_date: addDays(old, gap) }); toast(`Đã dời chương trình ${gap} ngày.`, { undo: () => db.update('user_settings', s.id, { program_start_date: old }) }) }
  return <Notice action={<Button sm variant="outline" onClick={move}>Học tiếp từ chỗ đã dừng</Button>}>Chào mừng bạn quay lại sau {gap} ngày. Bạn có thể theo tiếp lịch hiện tại, hoặc dời chương trình để không bỏ sót bài. Hôm nay chỉ một phần cũng đủ.</Notice>
}
