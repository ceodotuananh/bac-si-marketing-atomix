import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FlaskConical, Layers } from 'lucide-react'
import { db, useSettings, useTable } from '@/data/store'
import { useArticles, useProgram, useProgress } from '@/data/hooks'
import { monthRange, PROGRAM, PROGRAM_DAYS, QUARTERS } from '@/content/program'
import { isPractice } from '@/lib/metrics'
import { cn } from '@/lib/utils'
import { addDays, fmtDate, periodOf, today } from '@/lib/dates'
import { Badge, Button, Card, Check, Empty, Field, Input, LinkButton, Page, Progress, Stat, Textarea, toast } from '@/components/ui'
import { openEditor } from '@/components/records'

export default function Evolution() {
  const { month } = useParams()
  const m = PROGRAM.find((x) => String(x.month) === month)
  return month ? m ? <MonthPage key={month} m={m} /> : <Empty title="Không có tháng này" action={<LinkButton to="/evolution">Về chương trình</LinkButton>} /> : <Plan />
}
function Plan() {
  const s = useSettings(), day = useProgram(), pp = useTable('program_progress'), sessions = useTable('daily_sessions')
  const start = s?.program_start_date
  const ms = pp.reduce((n, p) => n + p.milestones.filter(Boolean).length, 0)
  return (
    <Page title="365 Evolution Plan" vi="Mười hai tháng, mỗi tháng một năng lực và một sản phẩm đầu ra."
      help="Chương trình chia 365 ngày thành 12 chặng: 11 chặng 30 ngày và chặng cuối 35 ngày. Mỗi tháng có lý thuyết, case study, bài tập, một thử nghiệm thật, sản phẩm đầu ra và KPI. Bạn có thể đọc trước bất kỳ tháng nào. Ngày bắt đầu đổi được trong Cài đặt.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Hôm nay" value={day ? `Ngày ${day.day}/365` : 'Chưa bắt đầu'} hint={start ? `${fmtDate(start)} – ${fmtDate(addDays(start, PROGRAM_DAYS - 1))}` : 'Đặt ngày bắt đầu trong Cài đặt'} /><Stat label="Ngày đã thực hành" value={sessions.filter(isPractice).length} /><Stat label="Mốc tuần hoàn thành" value={`${ms}/48`} /><Stat label="Tháng hoàn tất" value={`${pp.filter((p) => p.completed_on).length}/12`} /></div>
      {day?.finished && <Card title="Bạn đã đi hết 365 ngày"><p>Dành một buổi cho Annual Review, rồi đặt ngày bắt đầu mới cho chu kỳ tiếp theo trong Cài đặt.</p><div className="mt-3 flex gap-2"><LinkButton to={`/reviews/year/${periodOf('year', today()).start}`}>Viết Annual Review</LinkButton><LinkButton variant="outline" to="/settings">Bắt đầu chu kỳ mới</LinkButton></div></Card>}
      {([1, 2, 3, 4] as const).map((q) => <section key={q}><h2 className="text-lg font-semibold">Q{q} – {QUARTERS[q].name}</h2><p className="mb-3 text-mute">{QUARTERS[q].vi}. {QUARTERS[q].desc}</p>
        <div className="grid gap-3 md:grid-cols-3">{PROGRAM.filter((m) => m.quarter === q).map((m) => { const p = pp.find((x) => x.month === m.month), now = day?.month.month === m.month && !day.finished, r = start && monthRange(start, m.month); return <Link key={m.month} to={`/evolution/${m.month}`} className={cn('card flex flex-col p-4 hover:border-brand', now && 'border-brand')}>
          <span className="flex justify-between text-[13px] text-mute">Tháng {m.month}{p?.completed_on ? <Badge tone="brand">Hoàn tất</Badge> : now && <Badge tone="gold">Đang học</Badge>}</span><span className="mt-1 text-lg font-semibold">{m.title}</span><span className="text-sm text-mute">{m.subtitle}</span>
          <span className="mt-auto pt-4"><Progress value={(p?.milestones.filter(Boolean).length ?? 0) / 4} label={`Tiến độ tháng ${m.month}`} />{r && <span className="mt-1.5 block text-[13px] text-mute">{fmtDate(r.start)} – {fmtDate(r.end)}</span>}</span></Link> })}</div></section>)}
    </Page>
  )
}
function MonthPage({ m }: { m: (typeof PROGRAM)[number] }) {
  const s = useSettings(), day = useProgram(), arts = useArticles(), read = useProgress()
  const p = useTable('program_progress').find((x) => x.month === m.month)
  const set = (patch: object) => { const cur = db.rows('program_progress').find((x) => x.month === m.month); if (cur) db.update('program_progress', cur.id, patch); else db.insert('program_progress', { month: m.month, ...patch }) }
  const r = s?.program_start_date ? monthRange(s.program_start_date, m.month) : null
  const curWeek = day?.month.month === m.month && !day.finished ? day.week : -1
  const [wk, setWk] = useState(Math.max(0, curWeek))
  const ms = p?.milestones ?? [false, false, false, false]
  const startExp = () => openEditor('experiments', { preset: { title: m.experiment.title, hypothesis: m.experiment.hypothesis, method: m.experiment.method, success_metric: m.experiment.metric, kill_criteria: m.experiment.kill, start_on: today(), end_on: addDays(today(), 14), status: 'running', article_slug: m.articles[0], tags: [`Tháng ${m.month}`] } })
  return (
    <Page title={`Tháng ${m.month}: ${m.title}`} vi={m.subtitle} action={<Button variant={p?.completed_on ? 'outline' : 'primary'} onClick={() => { set({ completed_on: p?.completed_on ? null : today() }); toast(p?.completed_on ? 'Đã mở lại tháng này.' : 'Đã hoàn tất tháng. Tiếp theo là Monthly Review.') }}>{p?.completed_on ? 'Mở lại tháng' : 'Hoàn tất tháng'}</Button>}>
      <Link to="/evolution" className="no-print -mt-2 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink"><ArrowLeft className="size-4" />Q{m.quarter} {QUARTERS[m.quarter].name}{r && `, ${fmtDate(r.start)} – ${fmtDate(r.end)}`}</Link>
      <Card><p className="text-xl font-semibold">{m.question}</p><ul className="prose-apex mt-3 grid list-disc gap-1.5 pl-5 marker:text-brand">{m.goals.map((g) => <li key={g}>{g}</li>)}</ul></Card>
      <Card title="Weekly milestones"><div className="grid gap-4 lg:grid-cols-[280px_1fr]"><div className="grid content-start gap-1">{m.weeks.map((w, i) => <button key={w.title} type="button" aria-pressed={wk === i} onClick={() => setWk(i)} className={cn('flex justify-between gap-2 rounded-lg px-3 py-2 text-left', wk === i ? 'bg-brand-soft font-semibold text-brand' : 'hover:bg-soft')}><span>Tuần {i + 1}: {w.title}</span>{ms[i] ? <span aria-label="Đạt mốc">✓</span> : curWeek === i && <span className="text-[13px] font-normal">tuần này</span>}</button>)}</div>
        <div><p className="text-lg">{m.weeks[wk].focus}</p><ul className="prose-apex mt-2 grid list-disc gap-1 pl-5 marker:text-brand">{m.weeks[wk].actions.map((a) => <li key={a}>{a}</li>)}</ul><div className="mt-3 rounded-xl bg-soft px-4 py-2"><Check checked={!!ms[wk]} onChange={(v) => set({ milestones: ms.map((x, i) => (i === wk ? v : x)) })}><b>Mốc tuần {wk + 1}:</b> {m.weeks[wk].milestone}</Check></div></div></div></Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Lý thuyết"><p className="prose-apex">{m.theory}</p><h3 className="mb-1 mt-4 text-sm text-mute">Bài đọc trong tháng</h3><ul className="grid gap-1">{m.articles.map((slug) => { const a = arts.find((x) => x.slug === slug); return a && <li key={slug}><Link to={`/knowledge/${slug}`} className="flex justify-between gap-3 rounded-lg py-1 hover:text-brand"><span className="font-medium">{a.title}</span>{['read', 'applied'].includes(read.get(slug)?.status ?? '') && <Badge tone="brand">Đã đọc</Badge>}</Link></li> })}</ul></Card>
        <Card title={`Case study: ${m.caseStudy.title}`}><p className="prose-apex">{m.caseStudy.body}</p></Card>
        <Card title="Bài tập"><ol className="prose-apex grid list-decimal gap-2 pl-5">{m.exercises.map((x) => <li key={x}>{x}</li>)}</ol><Field label="Ghi chép bài tập" className="mt-4">{(id) => <Textarea id={id} value={p?.notes ?? ''} onChange={(e) => set({ notes: e.target.value })} />}</Field></Card>
        <Card title={`Thử nghiệm: ${m.experiment.title}`} action={<Button sm variant="outline" onClick={startExp}><FlaskConical className="size-4" />Bắt đầu</Button>}><dl className="grid gap-2">{([['Giả thuyết', m.experiment.hypothesis], ['Cách làm', m.experiment.method], ['Thước đo', m.experiment.metric], ['Điểm dừng', m.experiment.kill]] as const).map(([k, v]) => <div key={k}><dt className="text-sm text-mute">{k}</dt><dd>{v}</dd></div>)}</dl><Field label="Kết quả thử nghiệm" className="mt-4">{(id) => <Textarea id={id} rows={2} value={p?.experiment_result ?? ''} onChange={(e) => set({ experiment_result: e.target.value })} />}</Field></Card>
        <Card title="Sản phẩm đầu ra" action={<Button sm variant="outline" onClick={() => openEditor('assets', { preset: { title: m.outputs[0].replace(/ \(.*\)$/, ''), description: p?.output_note ?? '', tags: [`Tháng ${m.month}`] } })}><Layers className="size-4" />Lưu thành tài sản</Button>}><ul className="prose-apex grid list-disc gap-1 pl-5 marker:text-brand">{m.outputs.map((x) => <li key={x}>{x}</li>)}</ul><Field label="Mô tả sản phẩm đã tạo" className="mt-4">{(id) => <Textarea id={id} rows={2} value={p?.output_note ?? ''} onChange={(e) => set({ output_note: e.target.value })} />}</Field></Card>
        <Card title="KPI"><div className="grid gap-3">{m.kpis.map((k, i) => <Field key={k.name} label={k.name} hint={`Mục tiêu: ${k.target}`}>{(id) => <Input id={id} placeholder="Kết quả của bạn" value={p?.kpi_values[i] ?? ''} onChange={(e) => set({ kpi_values: m.kpis.map((_, j) => (j === i ? e.target.value : p?.kpi_values[j] ?? '')) })} />}</Field>)}</div></Card>
      </div>
      <Card title="Câu hỏi cho Monthly Review" action={<LinkButton sm to={`/reviews/month/${periodOf('month', r && r.end < today() ? r.end : today()).start}`}>Viết Monthly Review</LinkButton>}><ul className="prose-apex grid list-disc gap-1.5 pl-5 marker:text-brand">{m.review.map((x) => <li key={x}>{x}</li>)}</ul></Card>
    </Page>
  )
}
