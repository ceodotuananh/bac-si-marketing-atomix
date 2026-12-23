import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Printer } from 'lucide-react'
import { useTable } from '@/data/store'
import { usePeriodStats } from '@/data/period'
import { BLOCKS, TABLES, type TableName } from '@/data/types'
import { ASSET_TYPE, EXP_STATUS, OPP_STATUS, RESULT, STAGES } from '@/data/specs'
import { BLOCK_META } from '@/content/program'
import { completion, leverageIndex, thinkingScore } from '@/lib/metrics'
import { cn, exportCsv, mins, nf, pct, vnd } from '@/lib/utils'
import { addDays, diffDays, fmtDate, lastMonths, periodOf, shiftPeriod, startOfWeek, today } from '@/lib/dates'
import { Button, Card, DateInput, Dialog, Empty, Field, Logo, Page, Select, Stat, toast } from '@/components/ui'
import { csvCols } from '@/components/records'
import { Bars, Columns, Trend } from '@/components/charts'
import { Calibration, QuadrantGrid } from './Decisions'
import { MetricTrend } from './Reviews'
import { Disclaimer } from './Leverage'

const MODS = { practice: 'Thực hành', thinking: 'Tư duy', decisions: 'Quyết định', leverage: 'Đòn bẩy & thử nghiệm', projects: 'Dự án & mục tiêu', assets: 'Tài sản' }
type Mod = keyof typeof MODS
const EXPORTS: [TableName, string][] = [['daily_sessions', 'Phiên hằng ngày'], ['daily_reflections', 'Daily Journal'], ['thinking_sessions', 'Phiên phân tích'], ['decisions', 'Quyết định'], ['decision_outcomes', 'Kết quả quyết định'], ['leverage_opportunities', 'Cơ hội'], ['experiments', 'Thử nghiệm'], ['projects', 'Dự án'], ['project_tasks', 'Milestone và task'], ['assets', 'Tài sản'], ['goals', 'Mục tiêu'], ['weekly_reviews', 'Weekly Review'], ['monthly_reviews', 'Monthly Review'], ['quarterly_reviews', 'Quarterly Review'], ['annual_reviews', 'Annual Review']]

export default function Reports() {
  const t = today(), mo = periodOf('month', t)
  const [preset, setPreset] = useState('month'), [range, setRange] = useState<[string, string]>([mo.start, mo.end])
  const [mods, setMods] = useState<Mod[]>(Object.keys(MODS) as Mod[]), [exp, setExp] = useState(false)
  const [from, to] = range, st = usePeriodStats(from, to)
  const pick = (v: string) => {
    setPreset(v)
    const p = v === 'last' ? shiftPeriod('month', mo, -1) : v === 'week' || v === 'month' || v === 'quarter' || v === 'year' ? periodOf(v, t) : null
    if (p) setRange([p.start, p.end]); else if (v === '90') setRange([addDays(t, -89), t])
  }
  const monthly = useTable('monthly_reviews'), decisions = useTable('decisions'), outcomes = useTable('decision_outcomes'), thinking = useTable('thinking_sessions'), assetsAll = useTable('assets').filter((a) => !a.archived), goals = useTable('goals').filter((g) => !g.archived)
  const stop = to < t ? to : t, days = from > stop ? 0 : diffDays(stop, from) + 1
  const by = new Map(st.sessions.map((s) => [s.session_date, s]))
  const daily = days <= 45
  const practice = daily ? Array.from({ length: days }, (_, i) => { const d = addDays(from, i); return { label: fmtDate(d).slice(0, 5), value: completion(by.get(d)) * 100 } })
    : (() => { const w = new Map<string, number[]>(); for (let i = 0; i < days; i++) { const d = addDays(from, i), k = startOfWeek(d); w.set(k, [...(w.get(k) ?? []), completion(by.get(d)) * 100]) } return [...w].map(([k, v]) => ({ label: fmtDate(k).slice(0, 5), value: v.reduce((a, b) => a + b, 0) / v.length })) })()
  const score = lastMonths(t, 12).map((m) => ({ label: `${m.slice(5)}/${m.slice(2, 4)}`, score: thinkingScore(m, { monthly, decisions, outcomes, thinking }).score }))
  const on = (m: Mod) => mods.includes(m)
  const okE = st.experiments.filter((e) => e.status === 'success').length
  const live = st.projects.filter((p) => !p.archived)
  const g = goals.filter((x) => x.status !== 'dropped')
  return (
    <Page title="Analytics & Reports" vi={`${fmtDate(from)} – ${fmtDate(to)}`} help="Chọn khoảng thời gian và module cần xem. Mọi con số tính từ dữ liệu bạn đã nhập. Bấm In để lưu báo cáo thành PDF, hoặc Xuất CSV để lấy dữ liệu thô của từng bảng."
      action={<><Button variant="outline" onClick={() => setExp(true)}><Download className="size-4" />Xuất CSV</Button><Button onClick={() => print()}><Printer className="size-4" />In báo cáo</Button></>}>
      <div className="hidden print:block"><Logo /></div>
      <div className="no-print card grid gap-3 p-4">
        <div className="grid gap-3 sm:grid-cols-3"><Field label="Khoảng thời gian">{(id) => <Select id={id} value={preset} onChange={pick} options={[{ value: 'week', label: 'Tuần này' }, { value: 'month', label: 'Tháng này' }, { value: 'last', label: 'Tháng trước' }, { value: 'quarter', label: 'Quý này' }, { value: '90', label: '90 ngày qua' }, { value: 'year', label: 'Năm nay' }, { value: 'custom', label: 'Tuỳ chọn' }]} />}</Field><Field label="Từ ngày">{(id) => <DateInput id={id} value={from} onChange={(d) => { if (d) { setRange([d, d > to ? d : to]); setPreset('custom') } }} />}</Field><Field label="Đến ngày">{(id) => <DateInput id={id} value={to} onChange={(d) => { if (d) { setRange([d < from ? d : from, d]); setPreset('custom') } }} />}</Field></div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Module trong báo cáo">{(Object.keys(MODS) as Mod[]).map((m) => <button key={m} type="button" aria-pressed={on(m)} onClick={() => setMods(on(m) ? mods.filter((x) => x !== m) : [...mods, m])} className={cn('rounded-lg border px-3 py-1.5 text-sm', on(m) ? 'border-brand bg-brand-soft text-brand' : 'border-line-strong')}>{MODS[m]}</button>)}</div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6"><Stat label="Ngày thực hành" value={st.practiceDays} hint={mins(st.seconds)} /><Stat label="Hoàn thành" value={pct(st.completion)} /><Stat label="Quyết định" value={st.decisions.length} hint={st.processAvg != null ? `quy trình ${Math.round(st.processAvg)}/100` : undefined} /><Stat label="Thử nghiệm xong" value={st.experiments.length} hint={st.experiments.length ? `${okE} đạt ngưỡng` : undefined} /><Stat label="Cơ hội mới" value={st.opportunities.length} /><Stat label="Tài sản mới" value={st.assets.length} /></div>
      {!mods.length && <Empty title="Chưa chọn module nào">Bật ít nhất một module để xem báo cáo.</Empty>}
      <div className="grid gap-4 lg:grid-cols-2">
        {on('practice') && <><Card title={daily ? 'Mức hoàn thành từng ngày' : 'Mức hoàn thành trung bình theo tuần'}><Columns data={practice} name="Hoàn thành" unit="%" empty="Chưa có phiên nào trong khoảng này." /></Card><Card title="Thời gian theo từng phần"><Bars data={BLOCKS.map((b) => ({ label: BLOCK_META[b].name, value: Math.round(st.byBlock[b] / 60) }))} name="Phút" unit=" phút" empty="Bật đồng hồ trong Daily Upgrade để đo thời gian." /></Card></>}
        {on('thinking') && <><Card title="Thinking Score, 12 tháng"><Trend data={score} domain={[0, 100]} series={[{ key: 'score', name: 'Thinking Score' }]} empty="Chưa có Monthly Review, quyết định hay phiên phân tích." /></Card><Card title="Bảy năng lực, 12 tháng"><MetricTrend /></Card></>}
        {on('decisions') && <><Card title="Quy trình và kết quả, toàn bộ lịch sử"><QuadrantGrid /></Card><Card title="Độ chuẩn dự báo, toàn bộ lịch sử"><Calibration /></Card>
          {st.outcomes.length > 0 && <Card title="Quyết định được đánh giá trong kỳ" className="lg:col-span-2"><ul className="grid gap-2 text-sm">{st.outcomes.map((o) => { const d = decisions.find((x) => x.id === o.decision_id); return d && <li key={o.id} className="border-b border-line pb-2 last:border-0"><Link to={`/decisions/${d.id}`} className="font-medium hover:text-brand">{d.title}</Link>: {RESULT[o.result]}{d.probability != null && `, dự đoán ${d.probability}%`}{o.lesson && <span className="block text-mute">Bài học: {o.lesson}</span>}</li> })}</ul></Card>}</>}
        {on('leverage') && <><Card title="Cơ hội mới theo trạng thái"><Bars data={Object.entries(OPP_STATUS).map(([k, label]) => ({ label, value: st.opportunities.filter((o) => o.status === k).length }))} name="Cơ hội" empty="Chưa có cơ hội mới trong khoảng này." />{st.opportunities.length > 0 && <><ul className="mt-3 grid gap-1 text-sm">{[...st.opportunities].sort((a, b) => leverageIndex(b) - leverageIndex(a)).slice(0, 5).map((o) => <li key={o.id} className="flex justify-between gap-3"><span className="truncate">{o.title}</span><b>{leverageIndex(o)}</b></li>)}</ul><div className="mt-3"><Disclaimer /></div></>}</Card>
          <Card title="Thử nghiệm kết thúc">{st.experiments.length ? <ul className="grid gap-2 text-sm">{st.experiments.map((e) => <li key={e.id} className="border-b border-line pb-2 last:border-0"><b>{e.title}</b>: {EXP_STATUS[e.status]}{e.lesson && <span className="block text-mute">{e.lesson}</span>}</li>)}</ul> : <p className="text-sm text-mute">Chưa có thử nghiệm nào kết thúc.</p>}</Card></>}
        {on('projects') && <><Card title="Dự án theo giai đoạn, hiện tại"><Bars data={Object.entries(STAGES).map(([k, label]) => ({ label, value: live.filter((p) => p.stage === k).length }))} name="Dự án" empty="Chưa có dự án." />{live.length > 0 && <p className="mt-3 text-sm text-mute">Doanh thu thực tế {vnd(live.reduce((n, p) => n + (p.actual_revenue ?? 0), 0))} trên dự kiến {vnd(live.reduce((n, p) => n + (p.expected_revenue ?? 0), 0))}, chi phí {vnd(live.reduce((n, p) => n + (p.cost ?? 0), 0))}. {st.tasks.length} hạng mục hoàn thành trong kỳ.</p>}</Card>
          <Card title="Mục tiêu">{g.length ? <ul className="grid gap-2 text-sm">{g.map((x) => <li key={x.id} className="flex justify-between gap-3"><span>{x.title} <span className="text-mute">{x.period_key}</span></span><b>{x.status === 'done' ? 'Hoàn thành' : x.target ? pct((x.current ?? 0) / x.target) : 'Đang làm'}</b></li>)}</ul> : <p className="text-sm text-mute">Chưa có mục tiêu.</p>}</Card></>}
        {on('assets') && <><Card title="Tài sản mới theo nhóm"><Bars data={Object.entries(ASSET_TYPE).map(([k, label]) => ({ label, value: st.assets.filter((a) => a.asset_type === k).length }))} name="Tài sản" empty="Chưa có tài sản mới trong khoảng này." /></Card><Card title="Kho tài sản, hiện tại"><dl className="grid grid-cols-2 gap-3"><div><dt className="text-sm text-mute">Tổng tài sản</dt><dd className="text-xl font-semibold">{assetsAll.length}</dd></div><div><dt className="text-sm text-mute">Lượt dùng lại</dt><dd className="text-xl font-semibold">{nf(assetsAll.reduce((n, a) => n + a.usage_count, 0))}</dd></div><div className="col-span-2"><dt className="text-sm text-mute">Giá trị đo được</dt><dd className="text-xl font-semibold">{vnd(assetsAll.reduce((n, a) => n + (a.economic_value ?? 0), 0))}</dd></div></dl></Card></>}
      </div>
      {exp && <ExportDialog close={() => setExp(false)} />}
    </Page>
  )
}
function ExportDialog({ close }: { close: () => void }) {
  return <Dialog open onClose={close} title="Xuất CSV theo bảng"><p className="mb-3 text-sm text-mute">Xuất toàn bộ dữ liệu của bảng, không giới hạn theo khoảng thời gian. Tệp mở được bằng Excel và Google Sheets.</p><ul className="divide-y divide-line">{EXPORTS.filter(([t]) => TABLES.includes(t)).map(([t, name]) => <ExportRow key={t} t={t} name={name} />)}</ul></Dialog>
}
function ExportRow({ t, name }: { t: TableName; name: string }) {
  const rows = useTable(t) as unknown as Record<string, unknown>[]
  return <li className="flex items-center justify-between gap-3 py-2"><span>{name} <span className="text-mute">{rows.length} dòng</span></span><Button sm variant="outline" disabled={!rows.length} aria-label={`Tải CSV ${name}`} onClick={() => { exportCsv(`apex365-${t}-${today()}.csv`, rows, csvCols(rows)); toast(`Đã xuất ${rows.length} dòng.`) }}>Tải CSV</Button></li>
}
