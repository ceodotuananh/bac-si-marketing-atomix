import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUp, SlidersHorizontal } from 'lucide-react'
import { db, useProfile, useSettings, useTable } from '@/data/store'
import { DEFAULT_WIDGETS } from '@/data/defaults'
import { useArticles, useDay, useProgram, ensureSession } from '@/data/hooks'
import { BLOCKS } from '@/data/types'
import { BLOCK_META, QUARTERS } from '@/content/program'
import { DECISION_STATUS } from '@/data/specs'
import { blocksDone, completion, isPractice, leverageIndex, periodCompletion, sessionSeconds, streak, thinkingScore } from '@/lib/metrics'
import { cn, mins, pct } from '@/lib/utils'
import { addDays, fmtDate, hourNow, lastMonths, monthOf, periodOf, today, weekdayName } from '@/lib/dates'
import { Badge, Button, Card, Check, Dialog, IconButton, LinkButton, Page, Progress, Stat } from '@/components/ui'
import { Columns, RadarView, Trend } from '@/components/charts'
import { assetsByMonth } from './Compounding'
import { radarData } from './Leverage'

const NAMES: Record<string, string> = { focus: "Today's Focus", checklist: 'Daily Checklist', weekly: 'Weekly Priority', leverage: 'Leverage Radar Summary', assets: 'Asset Growth', thinking: 'Thinking Score Trend', decisions: 'Recent Decisions', reviews: 'Upcoming Reviews', chain: 'Chuỗi giá trị' }
const None = ({ children }: { children: ReactNode }) => <p className="text-sm text-mute">{children}</p>

export default function Overview() {
  const t = today(), s = useSettings(), profile = useProfile(), prog = useProgram(), day = useDay(t), arts = useArticles()
  const [edit, setEdit] = useState(false)
  const sessions = useTable('daily_sessions'), refl = useTable('daily_reflections'), decisions = useTable('decisions'), outcomes = useTable('decision_outcomes'), thinking = useTable('thinking_sessions'), monthly = useTable('monthly_reviews')
  const opps = useTable('leverage_opportunities').filter((o) => !o.archived && o.status !== 'rejected'), projects = useTable('projects'), assets = useTable('assets').filter((a) => !a.archived), exps = useTable('experiments')
  const weekly = useTable('weekly_reviews'), quarterly = useTable('quarterly_reviews'), annual = useTable('annual_reviews'), goals = useTable('goals').filter((g) => !g.archived), notes = useTable('article_progress')
  const h = hourNow(), hello = h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'
  const x = { monthly, decisions, outcomes, thinking }
  const trend = lastMonths(t, 12).map((m) => ({ label: `${m.slice(5)}/${m.slice(2, 4)}`, score: thinkingScore(m, x).score }))
  const months = trend.filter((r) => r.score != null), score = trend.at(-1)!.score
  const mo = periodOf('month', t), q = periodOf('quarter', t)
  const active = projects.filter((p) => !p.archived && p.stage !== 'completed')
  const next = BLOCKS.find((b) => !day.session?.blocks[b]?.done)
  const article = arts.find((a) => a.slug === (day.session?.article_slug ?? prog?.articleSlug))
  const lastPrio = (() => { const p = sessions.filter((d) => d.session_date < t).sort((a, b) => b.session_date.localeCompare(a.session_date))[0]; return refl.find((r) => r.session_id === p?.id)?.tomorrow_priority })()
  const lastWeekly = [...weekly].filter((w) => w.priorities.some((p) => p.trim())).sort((a, b) => b.period_key.localeCompare(a.period_key))[0]
  const qGoals = goals.filter((g) => g.horizon === 'quarter' && g.period_key === q.key && g.status === 'active')
  const prevQ = [...quarterly].filter((r) => r.period_start < q.start).sort((a, b) => b.period_start.localeCompare(a.period_start))[0]
  const qFocus = qGoals[0]?.title ?? prevQ?.priorities.find((p) => p.trim()) ?? (prog ? `${QUARTERS[prog.month.quarter].name}: ${QUARTERS[prog.month.quarter].vi}` : 'Chưa đặt')
  const top = [...opps].sort((a, b) => leverageIndex(b) - leverageIndex(a))
  const upcoming = [
    ...decisions.filter((d) => d.status === 'decided' && d.review_on && !d.archived).map((d) => ({ on: d.review_on!, name: d.title, kind: 'Quyết định', to: `/decisions/${d.id}` })),
    ...([['week', 'Weekly Review', weekly], ['month', 'Monthly Review', monthly], ['quarter', 'Quarterly Review', quarterly], ['year', 'Annual Review', annual]] as const).flatMap(([k, name, rows]) => { const p = periodOf(k, t); return rows.some((r) => r.period_key === p.key && r.completed) ? [] : [{ on: p.end, name, kind: 'Review', to: `/reviews/${k}/${p.start}` }] }),
  ].sort((a, b) => a.on.localeCompare(b.on)).slice(0, 6)
  const saved = s?.widgets ?? DEFAULT_WIDGETS
  const widgets = [...saved.filter((w) => NAMES[w.id]), ...DEFAULT_WIDGETS.filter((w) => !saved.some((z) => z.id === w.id))]
  const setW = (w: typeof widgets) => s && db.update('user_settings', s.id, { widgets: w })
  const chain: [string, number, string][] = [['Bài đã đọc', notes.filter((n) => n.status !== 'reading').length, '/knowledge'], ['Thử nghiệm', exps.length, '/intelligence'], ['Cơ hội', opps.length, '/leverage'], ['Dự án', projects.length, '/business'], ['Tài sản', assets.length, '/compounding'], ['Mục tiêu', goals.length, '/business?tab=goals']]

  const W: Record<string, { wide?: boolean; tall?: boolean; el: ReactNode }> = {
    focus: { wide: true, el: <Card className="border-brand/40"><div className="flex flex-wrap items-center justify-between gap-4"><div className="min-w-0 flex-1 basis-72">
      <p className="text-sm text-mute">Hôm nay cần làm{prog && `, ngày ${prog.day}/365, tháng ${prog.month.month}: ${prog.month.title}`}</p>
      <h2 className="mt-1 text-xl font-semibold">{!next ? 'Bạn đã hoàn thành phiên hôm nay' : blocksDone(day.session) ? `Tiếp tục phần ${BLOCK_META[next].name}` : 'Bắt đầu phiên 60 phút'}</h2>
      <p className="mt-1">{!next ? 'Phần còn lại của ngày dành cho công việc và nghỉ ngơi.' : next === 'learn' && article ? `Mở đầu bằng bài ${article.title}: ${article.subtitle}` : BLOCK_META[next].goal}</p>
      {(day.reflection?.main_problem || lastPrio) && <p className="mt-2 text-sm"><span className="text-mute">{day.reflection?.main_problem ? 'Vấn đề hôm nay: ' : 'Ưu tiên đã chọn hôm trước: '}</span>{day.reflection?.main_problem || lastPrio}</p>}
      </div><LinkButton to="/daily" variant={next ? 'primary' : 'outline'}>{next ? 'Vào phiên hôm nay' : 'Xem lại phiên'}<ArrowRight className="size-4" /></LinkButton></div></Card> },
    checklist: { tall: true, el: <Card title="Daily Checklist" action={<LinkButton sm variant="ghost" to="/daily">Mở</LinkButton>}>{BLOCKS.map((b) => <Check key={b} checked={!!day.session?.blocks[b].done} onChange={(done) => { const z = ensureSession(t, prog?.articleSlug ?? null); const c = db.get('daily_sessions', z.id)!; db.update('daily_sessions', z.id, { blocks: { ...c.blocks, [b]: { ...c.blocks[b], done } } }) }}><span className="font-medium">{BLOCK_META[b].name}</span> <span className="text-mute">{BLOCK_META[b].minutes} phút</span></Check>)}{day.tasks.map((k) => <Check key={k.id} checked={k.done} onChange={(done) => db.update('daily_tasks', k.id, { done })}>{k.title}</Check>)}</Card> },
    weekly: { el: <Card title="Weekly Priority" action={<LinkButton sm variant="ghost" to={`/reviews/week/${periodOf('week', t).start}`}>Review tuần</LinkButton>}>{lastWeekly ? <><ol className="grid list-decimal gap-1.5 pl-5">{lastWeekly.priorities.filter((p) => p.trim()).map((p) => <li key={p}>{p}</li>)}</ol><p className="mt-3 text-[13px] text-mute">Từ {periodOf('week', lastWeekly.period_start).label}</p></> : prog ? <><p>{prog.month.weeks[prog.week].focus}</p><p className="mt-2 text-sm text-mute">Mốc tuần {prog.week + 1}: {prog.month.weeks[prog.week].milestone}</p></> : <None>Viết Weekly Review để chọn ba ưu tiên.</None>}</Card> },
    leverage: { tall: true, el: <Card title="Leverage Radar Summary" action={<LinkButton sm variant="ghost" to="/leverage">Mở</LinkButton>}>{top[0] ? <><RadarView data={radarData(top[0])} height={240} /><ul className="grid gap-1.5 text-sm">{top.slice(0, 3).map((o) => <li key={o.id} className="flex justify-between gap-3"><Link className="min-w-0 truncate font-medium hover:text-brand" to={`/leverage/${o.id}`}>{o.title}</Link><span className="font-semibold">{leverageIndex(o)}</span></li>)}</ul></> : <None>Chưa có cơ hội. Chấm điểm một ý tưởng để so sánh.</None>}</Card> },
    assets: { el: <Card title="Asset Growth" action={<LinkButton sm variant="ghost" to="/compounding">Mở</LinkButton>}>{assets.length ? <Columns data={assetsByMonth(assets, 6)} name="Tài sản mới" height={190} empty="Chưa có tài sản mới trong 6 tháng qua." /> : <None>Chưa có tài sản. Phần BUILD trong phiên hằng ngày là nơi tạo ra tài sản đầu tiên.</None>}</Card> },
    thinking: { el: <Card title="Thinking Score Trend">{months.length > 1 ? <Trend data={trend} domain={[0, 100]} height={190} series={[{ key: 'score', name: 'Thinking Score' }]} empty="" /> : <None>{score != null ? `Điểm tháng này: ${score}/100. Xu hướng hiện khi có từ hai tháng dữ liệu.` : 'Điểm được tính từ Monthly Review, quyết định và phiên phân tích của bạn.'}</None>}</Card> },
    decisions: { el: <Card title="Recent Decisions" action={<LinkButton sm variant="ghost" to="/decisions">Mở</LinkButton>}>{decisions.length ? <ul className="grid gap-2 text-sm">{[...decisions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5).map((d) => <li key={d.id} className="flex items-center justify-between gap-3"><Link className="min-w-0 truncate font-medium hover:text-brand" to={`/decisions/${d.id}`}>{d.title}</Link><Badge tone={d.status === 'reviewed' ? 'brand' : d.status === 'decided' ? 'gold' : 'neutral'}>{DECISION_STATUS[d.status]}</Badge></li>)}</ul> : <None>Chưa ghi quyết định nào.</None>}</Card> },
    reviews: { el: <Card title="Upcoming Reviews">{!upcoming.length && <None>Không có kỳ đánh giá nào đang chờ.</None>}<ul className="grid gap-2 text-sm">{upcoming.map((u) => <li key={u.to} className="flex justify-between gap-3"><Link to={u.to} className="min-w-0 truncate font-medium hover:text-brand">{u.name}</Link><span className={cn('shrink-0', u.on < t ? 'text-danger' : u.on <= addDays(t, 2) ? 'text-gold-ink' : 'text-mute')}>{u.on < t ? 'Quá hạn ' : ''}{fmtDate(u.on)}</span></li>)}</ul></Card> },
    chain: { wide: true, el: <Card title="Từ bài học đến tài sản"><ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">{chain.map(([l, n, to]) => <li key={l}><Link to={to} className="block rounded-xl bg-soft p-3 hover:text-brand"><span className="block text-xl font-semibold">{n}</span><span className="text-sm text-mute">{l}</span></Link></li>)}</ol></Card> },
  }
  return (
    <Page title={`${hello}${profile?.full_name ? `, ${profile.full_name}` : ''}`} vi={`${weekdayName(t)}, ${fmtDate(t)}`} action={<Button variant="outline" onClick={() => setEdit(true)}><SlidersHorizontal className="size-4" />Tuỳ chỉnh</Button>}
      help="Khối đầu trang cho biết việc cần làm hôm nay. Các con số lấy trực tiếp từ dữ liệu bạn nhập. Thinking Score là trung bình có trọng số của Thinking Quality trong Monthly Review (40), chất lượng quy trình quyết định (30) và độ sâu phiên phân tích (30); thành phần chưa có dữ liệu sẽ được bỏ qua.">
      {widgets.some((w) => w.id === 'focus' && w.on) && W.focus.el}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat to="/daily" label="Daily Progress" value={pct(completion(day.session))} hint={`${blocksDone(day.session)}/6 phần, ${mins(day.session ? sessionSeconds(day.session) : 0)}`} />
        <Stat to="/daily" label="Daily Streak" term="Streak" value={`${streak(sessions, t)} ngày`} hint={`${sessions.filter(isPractice).length} ngày đã thực hành`} />
        <Stat to="/reports" label="Thinking Score" term="Thinking Score" value={score ?? '—'} hint={score == null ? 'Chưa có dữ liệu tháng này' : `tháng ${monthOf(t).slice(5)}`} />
        <Stat to="/leverage" label="Leverage Opportunities" value={opps.length} hint={top[0] ? `cao nhất ${leverageIndex(top[0])}/100` : undefined} />
        <Stat to="/business" label="Active Projects" value={active.length} /><Stat to="/compounding" label="Accumulated Assets" value={assets.length} hint={`${assets.filter((a) => monthOf(a.created_on) === monthOf(t)).length} mới trong tháng`} />
        <Stat to="/reviews" label="Monthly Progress" value={pct(periodCompletion(sessions, mo.start, mo.end, t, s?.program_start_date))} hint={mo.label} />
        <Link to="/business?tab=goals" className="card min-w-0 p-4 hover:border-brand"><span className="text-[13px] text-mute">Quarterly Focus</span><span className="mt-1 line-clamp-2 block font-semibold leading-snug">{qFocus}</span>{qGoals[0]?.target ? <span className="mt-2 block"><Progress value={(qGoals[0].current ?? 0) / qGoals[0].target} label="Tiến độ trọng tâm quý" /></span> : <span className="text-[13px] text-mute">{q.label}</span>}</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-flow-dense xl:grid-cols-3">{widgets.filter((w) => w.on && w.id !== 'focus').map((w) => <div key={w.id} className={cn('grid min-w-0', W[w.id].wide && 'md:col-span-2 xl:col-span-3', W[w.id].tall && 'xl:row-span-2')}>{W[w.id].el}</div>)}</div>
      <Dialog open={edit} onClose={() => setEdit(false)} title="Tuỳ chỉnh widget" footer={<><Button variant="outline" onClick={() => setW(DEFAULT_WIDGETS)}>Về mặc định</Button><Button onClick={() => setEdit(false)}>Xong</Button></>}>
        <ul>{widgets.map((w, i) => { const mv = (d: number) => { const n = [...widgets]; [n[i], n[i + d]] = [n[i + d], n[i]]; setW(n) }; return <li key={w.id} className="flex items-center gap-1"><Check className="flex-1" checked={w.on} onChange={(on) => setW(widgets.map((z) => (z.id === w.id ? { ...z, on } : z)))}><span className="text-ink">{NAMES[w.id]}</span></Check><IconButton label={`Đưa ${NAMES[w.id]} lên`} disabled={i === 0} onClick={() => mv(-1)}><ArrowUp className="size-4" /></IconButton><IconButton label={`Đưa ${NAMES[w.id]} xuống`} disabled={i === widgets.length - 1} onClick={() => mv(1)}><ArrowDown className="size-4" /></IconButton></li> })}</ul>
      </Dialog>
    </Page>
  )
}
