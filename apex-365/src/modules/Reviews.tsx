import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Printer, Target } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { usePeriodStats } from '@/data/period'
import type { Goal } from '@/data/types'
import { EXP_STATUS } from '@/data/specs'
import { mins, nf, pct } from '@/lib/utils'
import { fmtDate, lastMonths, periodOf, shiftPeriod, today, type Period, type PeriodKind } from '@/lib/dates'
import { Badge, Button, Card, Empty, Field, IconButton, Input, LinkButton, Notice, Page, Range, Stat, Textarea, toast } from '@/components/ui'
import { Trend } from '@/components/charts'

const T = { week: 'weekly_reviews', month: 'monthly_reviews', quarter: 'quarterly_reviews', year: 'annual_reviews' } as const
const NAME = { week: 'Weekly Review', month: 'Monthly Review', quarter: 'Quarterly Review', year: 'Annual Review' }
export const METRICS = [
  ['thinking_quality', 'Thinking Quality', 'Tôi có nghĩ chậm và nhiều chiều ở việc quan trọng không?'], ['decision_quality', 'Decision Quality', 'Quyết định có mục tiêu, phương án, bằng chứng và ngày đánh giá lại không?'],
  ['leverage_capability', 'Leverage Capability', 'Bao nhiêu kết quả đến từ công nghệ, nội dung, con người, vốn, IP thay vì giờ của tôi?'], ['experiment_velocity', 'Experiment Velocity', 'Tôi có chạy và kết luận thử nghiệm đều không?'],
  ['asset_growth', 'Asset Growth', 'Kho tài sản có dày lên và được dùng lại không?'], ['system_independence', 'System Independence', 'Nếu tôi nghỉ một tuần, việc nào vẫn chạy?'], ['compounding_progress', 'Compounding Progress', 'Kết quả tháng này có làm tháng sau dễ hơn không?'],
] as const
type F = [string, string, string?]
const TEXT: Record<PeriodKind, F[]> = {
  week: [['biggest_win', 'Thành quả lớn nhất'], ['biggest_problem', 'Vấn đề lớn nhất'], ['bottleneck', 'Điểm nghẽn'], ['wrong_assumptions', 'Những giả định sai'], ['leverage_opportunity', 'Cơ hội đòn bẩy'], ['new_assets', 'Tài sản mới'], ['stop_doing', 'Việc cần dừng']],
  month: [['highlights', 'Điều đáng ghi nhớ nhất trong tháng'], ['adjustments', 'Điều cần điều chỉnh'], ['next_focus', 'Trọng tâm tháng tới']],
  quarter: [['system_review', 'Đánh giá hệ thống', 'Hệ thống nào chạy không cần bạn? Hệ thống nào vẫn vỡ?'], ['goal_review', 'Đánh giá mục tiêu', 'Đạt, chưa đạt và vì sao?'], ['asset_review', 'Đánh giá tài sản', 'Tài sản nào được dùng thật?'], ['leverage_review', 'Đánh giá đòn bẩy', 'Đòn bẩy nào tạo kết quả không tỷ lệ với công sức?'], ['reallocation', 'Tái phân bổ nguồn lực', 'Rút tiền, người, thời gian khỏi đâu và dồn vào đâu?']],
  year: [['summary', 'Tổng kết 365 ngày'], ['capability_review', 'Báo cáo năng lực', 'So với điểm xuất phát, bạn nghĩ và quyết định khác gì?'], ['asset_review', 'Báo cáo tài sản'], ['decision_review', 'Báo cáo quyết định', 'Mẫu lặp lại trong các quyết định tốt và chưa tốt'], ['project_review', 'Báo cáo dự án'], ['next_strategy', 'Chiến lược năm tiếp theo']],
}
const QSCORE: F[] = [['system_score', 'Hệ thống'], ['goal_score', 'Mục tiêu'], ['asset_score', 'Tài sản'], ['leverage_score', 'Đòn bẩy']]
const NEXT: Partial<Record<PeriodKind, { horizon: Goal['horizon']; label: string }>> = { week: { horizon: 'month', label: 'tháng này' }, quarter: { horizon: 'quarter', label: 'quý sau' }, year: { horizon: 'year', label: 'năm sau' } }

export function MetricTrend() {
  const rows = useTable('monthly_reviews')
  const data = lastMonths(today(), 12).map((m) => { const r = rows.find((x) => x.period_key === m); const v = r ? METRICS.map(([k]) => r[k]).filter((x): x is number => x != null) : []; return { label: `${m.slice(5)}/${m.slice(2, 4)}`, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null } })
  return <Trend data={data} domain={[0, 10]} series={[{ key: 'avg', name: 'Trung bình 7 chỉ số' }]} empty="Hoàn thành Monthly Review đầu tiên để có điểm xuất phát." />
}
export default function Reviews() {
  const { kind, date } = useParams()
  return kind && kind in T && /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') ? <ReviewPage key={kind + date} kind={kind as PeriodKind} p={periodOf(kind as PeriodKind, date!)} /> : <Hub />
}
function Hub() {
  const all = { week: useTable('weekly_reviews'), month: useTable('monthly_reviews'), quarter: useTable('quarterly_reviews'), year: useTable('annual_reviews') }
  const kinds = Object.keys(T) as PeriodKind[]
  const past = kinds.flatMap((k) => all[k].map((r) => ({ k, r }))).sort((a, b) => b.r.period_start.localeCompare(a.r.period_start))
  const monthly = [...all.month].sort((a, b) => b.period_key.localeCompare(a.period_key))[0]
  return (
    <Page title="Weekly & Monthly Review" vi="Dừng lại, nhìn số liệu thật, rồi chọn việc kế tiếp." help="Mỗi trang review hiển thị số liệu thật của kỳ đó bên cạnh câu hỏi, để câu trả lời dựa vào bằng chứng thay vì trí nhớ. Ưu tiên của Weekly Review hiện trên Overview. Ưu tiên quý và năm có thể chuyển thành mục tiêu.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{kinds.map((k) => { const p = periodOf(k, today()), r = all[k].find((x) => x.period_key === p.key); return <Card key={k}><h2 className="font-semibold">{NAME[k]}</h2><p className="mb-3 text-sm text-mute">{p.label}</p><LinkButton sm variant={r?.completed ? 'outline' : 'primary'} to={`/reviews/${k}/${p.start}`}>{r?.completed ? 'Xem lại' : r ? 'Viết tiếp' : 'Bắt đầu'}</LinkButton></Card> })}</div>
      <div className="grid gap-4 lg:grid-cols-2"><Card title="Xu hướng 12 tháng"><MetricTrend /></Card>
        <Card title={monthly ? `Bảy chỉ số, ${periodOf('month', monthly.period_start).label}` : 'Bảy chỉ số tháng'}>{monthly ? <dl className="grid gap-2">{METRICS.map(([k, l]) => <div key={k} className="flex justify-between border-b border-line pb-1.5 text-sm last:border-0"><dt>{l}</dt><dd className="font-semibold">{monthly[k] ?? '—'}/10</dd></div>)}</dl> : <p className="text-sm text-mute">Chưa có Monthly Review nào.</p>}</Card></div>
      <Card title="Lịch sử">{past.length ? <ul className="divide-y divide-line">{past.map(({ k, r }) => <li key={r.id}><Link to={`/reviews/${k}/${r.period_start}`} className="flex flex-wrap justify-between gap-2 py-2.5 hover:text-brand"><span><span className="font-medium">{NAME[k]}</span> <span className="text-mute">{periodOf(k, r.period_start).label}</span></span><Badge tone={r.completed ? 'brand' : 'neutral'}>{r.completed ? 'Hoàn tất' : 'Đang viết'}</Badge></Link></li>)}</ul> : <Empty title="Chưa có review nào">Weekly Review mất khoảng 20 phút, phù hợp nhất vào cuối tuần.</Empty>}</Card>
    </Page>
  )
}
function ReviewPage({ kind, p }: { kind: PeriodKind; p: Period }) {
  const go = useNavigate(), table = T[kind]
  const row = useTable(table).find((r) => r.period_key === p.key) as (Record<string, unknown> & { id: string; completed: boolean }) | undefined
  const goals = useTable('goals'), st = usePeriodStats(p.start, p.end)
  const set = (patch: Record<string, unknown>) => {
    const cur = db.rows(table).find((r) => r.period_key === p.key)
    if (cur) db.update(table, cur.id, patch as never)
    else db.insert(table, { period_key: p.key, period_start: p.start, ...patch } as never)
  }
  const s = (k: string) => (row?.[k] as string) ?? '', n = (k: string) => (row?.[k] as number | null) ?? null
  const prios = (row?.priorities as string[]) ?? ['', '', '']
  const next = shiftPeriod(kind, p, 1), nx = NEXT[kind]
  const toGoals = () => {
    const horizon = nx!.horizon, key = kind === 'week' ? periodOf('month', p.end).key : next.key
    const fresh = prios.map((x) => x.trim()).filter((x) => x && !goals.some((g) => g.title === x && g.period_key === key))
    fresh.forEach((title) => db.insert('goals', { title, horizon, period_key: key, source_review: p.key }))
    toast(fresh.length ? `Đã tạo ${fresh.length} mục tiêu cho ${key}.` : 'Các ưu tiên này đã có trong mục tiêu.')
  }
  const text = TEXT[kind].map(([k, label, hint]) => <Field key={k} label={label} hint={hint}>{(id) => <Textarea id={id} rows={kind === 'week' ? 2 : 4} value={s(k)} onChange={(e) => set({ [k]: e.target.value })} />}</Field>)
  const future = p.start > today()
  return (
    <Page title={NAME[kind]} vi={p.label} action={<><IconButton label="Kỳ trước" onClick={() => go(`/reviews/${kind}/${shiftPeriod(kind, p, -1).start}`)}><ChevronLeft className="size-5" /></IconButton><IconButton label="Kỳ sau" disabled={next.start > today()} onClick={() => go(`/reviews/${kind}/${next.start}`)}><ChevronRight className="size-5" /></IconButton><Button variant="outline" onClick={() => print()}><Printer className="size-4" />In</Button><Button variant={row?.completed ? 'outline' : 'primary'} disabled={!row} onClick={() => { set({ completed: !row?.completed }); toast(row?.completed ? 'Đã mở lại review.' : 'Đã hoàn tất review.') }}>{row?.completed ? 'Mở lại' : 'Hoàn tất'}</Button></>}>
      {future && <Notice>Kỳ này chưa bắt đầu.</Notice>}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 content-start gap-4">
          {kind === 'month' && <Card title="Chấm bảy chỉ số, 1–10"><div className="grid gap-5">{METRICS.map(([k, l, q]) => <Field key={k} label={l} hint={q} term={l}>{(id) => <><Range id={id} value={n(k)} onChange={(v) => set({ [k]: v })} />{k === 'decision_quality' && st.processAvg != null && <p className="text-[13px] text-mute">Dữ liệu gợi ý khoảng {nf(st.processAvg / 10, 1)} (chất lượng quy trình của {st.decisions.length} quyết định).</p>}</>}</Field>)}</div></Card>}
          {kind === 'quarter' && <Card title="Chấm bốn mặt, 1–10"><div className="grid gap-4 sm:grid-cols-2">{QSCORE.map(([k, l]) => <Field key={k} label={l}>{(id) => <Range id={id} value={n(k)} onChange={(v) => set({ [k]: v })} />}</Field>)}</div></Card>}
          <Card title={kind === 'week' ? 'Nhìn lại tuần' : 'Nhận định'}><div className="grid gap-4">{text}</div></Card>
          {nx && <Card title={kind === 'week' ? 'Ba ưu tiên tiếp theo' : `Ưu tiên ${nx.label}`} action={<Button sm variant="outline" disabled={!prios.some((x) => x.trim())} onClick={toGoals}><Target className="size-4" />Chuyển thành mục tiêu {nx.label}</Button>}><div className="grid gap-2">{prios.map((v, i) => <Input key={i} aria-label={`Ưu tiên ${i + 1}`} placeholder={`Ưu tiên ${i + 1}`} value={v} onChange={(e) => set({ priorities: prios.map((x, j) => (j === i ? e.target.value : x)) })} />)}</div></Card>}
        </div>
        <Evidence st={st} p={p} goals={goals} />
      </div>
    </Page>
  )
}
function Evidence({ st, p, goals }: { st: ReturnType<typeof usePeriodStats>; p: Period; goals: Goal[] }) {
  const g = goals.filter((x) => x.period_key === p.key && !x.archived)
  const lessons = st.reflections.filter((r) => r.lesson.trim())
  const list = (title: string, xs: { id: string; to: string; t: string; side?: string }[]) => xs.length > 0 && <div><h3 className="mb-1 text-sm text-mute">{title}</h3><ul className="grid gap-1 text-sm">{xs.slice(0, 8).map((x) => <li key={x.id} className="flex justify-between gap-2"><Link to={x.to} className="min-w-0 truncate font-medium hover:text-brand">{x.t}</Link>{x.side && <span className="shrink-0 text-mute">{x.side}</span>}</li>)}</ul></div>
  return (
    <aside className="grid content-start gap-4">
      <div className="grid grid-cols-2 gap-3"><Stat label="Ngày thực hành" value={st.practiceDays} hint={mins(st.seconds)} /><Stat label="Hoàn thành" value={pct(st.completion)} /><Stat label="Quyết định" value={st.decisions.length} hint={st.processAvg != null ? `quy trình ${Math.round(st.processAvg)}/100` : undefined} /><Stat label="Tài sản mới" value={st.assets.length} /></div>
      <Card title="Số liệu trong kỳ"><div className="grid gap-4">
        {list('Mục tiêu', g.map((x) => ({ id: x.id, to: '/business?tab=goals', t: x.title, side: x.target ? pct((x.current ?? 0) / x.target) : undefined })))}
        {list('Thử nghiệm kết thúc', st.experiments.map((x) => ({ id: x.id, to: `/intelligence?exp=${x.id}`, t: x.title, side: EXP_STATUS[x.status] })))}
        {list('Quyết định', st.decisions.map((x) => ({ id: x.id, to: `/decisions/${x.id}`, t: x.title })))}
        {list('Tài sản', st.assets.map((x) => ({ id: x.id, to: `/compounding?asset=${x.id}`, t: x.title })))}
        {list('Cơ hội mới', st.opportunities.map((x) => ({ id: x.id, to: `/leverage/${x.id}`, t: x.title })))}
        {list('Hạng mục dự án hoàn thành', st.tasks.map((x) => ({ id: x.id, to: `/business/${x.project_id}`, t: x.title })))}
        {lessons.length > 0 && <div><h3 className="mb-1 text-sm text-mute">Bài học trong nhật ký</h3><ul className="grid gap-1.5 text-sm">{lessons.slice(-7).map((r) => <li key={r.id}><Link to={`/daily/${r.date}`} className="text-mute hover:text-brand">{fmtDate(r.date).slice(0, 5)}</Link> {r.lesson}</li>)}</ul></div>}
        {!g.length && !st.experiments.length && !st.decisions.length && !st.assets.length && !st.opportunities.length && !st.tasks.length && !lessons.length && <p className="text-sm text-mute">Chưa có dữ liệu trong kỳ này. Bạn vẫn có thể viết review từ trí nhớ.</p>}
      </div></Card>
    </aside>
  )
}
