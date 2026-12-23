import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye, Plus, Radar } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { recall, useArticles, useProgress } from '@/data/hooks'
import { EXP_STATUS } from '@/data/specs'
import { experimentDone } from '@/lib/metrics'
import { cn, vnd } from '@/lib/utils'
import { diffDays, fmtDate, today } from '@/lib/dates'
import { Badge, Button, Card, Empty, LinkButton, Page, Select, Stat, Tabs } from '@/components/ui'
import { ArticleChip, LinkChip, openEditor, opts, RecordActions, Tags, useFilter } from '@/components/records'
import type { Experiment } from '@/data/types'

type Tab = 'experiments' | 'recall' | 'notes'
export default function Intelligence() {
  const [sp, setSp] = useSearchParams()
  const tab = (sp.get('tab') as Tab) ?? 'experiments'
  const exps = useTable('experiments'), prog = [...useProgress().values()], arts = useArticles()
  const due = prog.filter((p) => p.next_review_on && p.next_review_on <= today())
  const done = exps.filter(experimentDone)
  return (
    <Page title="Intelligence OS" vi="Vòng lặp học: đọc, thử, ghi bằng chứng, nhớ lâu." action={<Button onClick={() => openEditor('experiments')}><Plus className="size-4" />Thử nghiệm mới</Button>}
      help="Thử nghiệm biến bài học thành bằng chứng: viết giả thuyết, ngưỡng thành công và điều kiện dừng trước khi chạy. Tab Ôn tập nhắc lại bài đã đọc theo khoảng cách giãn dần. Tab Ghi chép gom mọi bài làm và ghi chú của bạn.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Bài đã đọc" value={prog.filter((p) => p.status !== 'reading').length} hint={`${prog.filter((p) => p.status === 'applied').length} bài đã áp dụng`} />
        <Stat label="Bài cần ôn hôm nay" value={due.length} /><Stat label="Thử nghiệm đang chạy" value={exps.filter((e) => e.status === 'running').length} />
        <Stat label="Thử nghiệm hoàn tất" term="Experiment Velocity" value={done.length} hint={`${done.filter((e) => e.lesson.trim()).length} có bài học`} />
      </div>
      <Tabs label="Nội dung" value={tab} onChange={(t) => setSp({ tab: t }, { replace: true })} tabs={[{ id: 'experiments', label: `Thử nghiệm (${exps.filter((e) => !e.archived).length})` }, { id: 'recall', label: `Ôn tập (${due.length})` }, { id: 'notes', label: 'Ghi chép' }]} />
      {tab === 'experiments' && <Experiments rows={exps} focus={sp.get('exp')} />}
      {tab === 'recall' && (due.length ? <div className="grid gap-3">{due.map((p) => { const a = arts.find((x) => x.slug === p.article_slug); return a && <Recall key={p.id} title={a.title} subtitle={a.subtitle} summary={a.summary} slug={a.slug} notes={p.notes} stage={p.review_stage} answer={(ok) => recall(p, ok)} /> })}</div>
        : <Empty title="Hôm nay không có bài cần ôn" action={<LinkButton to="/knowledge" variant="outline">Mở thư viện</LinkButton>}>Khi bạn đánh dấu đã đọc một bài, bài đó sẽ xuất hiện ở đây sau 1, 7, 21, 60 và 120 ngày.</Empty>)}
      {tab === 'notes' && (() => {
        const list = prog.filter((p) => p.notes.trim() || p.exercise_answer.trim())
        return list.length ? <div className="grid gap-3">{list.map((p) => { const a = arts.find((x) => x.slug === p.article_slug); return a && <Card key={p.id} title={<Link to={`/knowledge/${a.slug}`} className="hover:text-brand">{a.title}</Link>}>{p.notes.trim() && <p className="whitespace-pre-line"><span className="text-sm text-mute">Ghi chú: </span>{p.notes}</p>}{p.exercise_answer.trim() && <p className="mt-2 whitespace-pre-line"><span className="text-sm text-mute">Bài làm: </span>{p.exercise_answer}</p>}</Card> })}</div>
          : <Empty title="Chưa có ghi chép">Ghi chú và bài làm trong từng bài học sẽ được gom tại đây.</Empty>
      })()}
    </Page>
  )
}
function Recall({ title, subtitle, summary, slug, notes, stage, answer }: { title: string; subtitle: string; summary: string; slug: string; notes: string; stage: number; answer: (ok: boolean) => void }) {
  const [show, setShow] = useState(false)
  return (
    <Card title={title} action={<span className="text-[13px] text-mute">Lần ôn {stage + 1}/5</span>}>
      <p>Trước khi xem: nói lại ý chính của <b>{subtitle}</b> trong một câu, và một lần bạn đã gặp nó.</p>
      {show ? <div className="mt-3 grid gap-3"><p className="rounded-xl bg-soft p-4">{summary}{notes && <span className="mt-2 block text-sm text-mute">Ghi chú của bạn: {notes}</span>}</p><div className="flex flex-wrap gap-2"><Button onClick={() => answer(true)}>Tôi nhớ đúng</Button><Button variant="outline" onClick={() => answer(false)}>Chưa nhớ, ôn lại mai</Button><LinkButton variant="ghost" to={`/knowledge/${slug}`}>Đọc lại bài</LinkButton></div></div>
        : <Button variant="outline" className="mt-3" onClick={() => setShow(true)}><Eye className="size-4" />Xem đáp án</Button>}
    </Card>
  )
}
function Experiments({ rows, focus }: { rows: Experiment[]; focus: string | null }) {
  const { list, bar, active } = useFilter([...rows].sort((a, b) => b.created_at.localeCompare(a.created_at)), { text: (r) => [r.title, r.hypothesis, r.method, r.result, r.lesson, r.tags], status: { get: (r) => r.status, options: EXP_STATUS }, date: (r) => r.start_on, csv: 'experiments' })
  const ref = useRef<HTMLLIElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'center' }) }, [focus])
  const toOpp = (e: Experiment) => openEditor('leverage_opportunities', { preset: { title: e.title.replace(/^Thử nghiệm: /, ''), description: e.hypothesis, status: e.status === 'success' ? 'validated' : 'testing', article_slug: e.article_slug }, onSaved: (o) => db.update('experiments', e.id, { opportunity_id: o.id }) })
  if (!rows.length) return <Empty title="Chưa có thử nghiệm" action={<Button onClick={() => openEditor('experiments')}>Tạo thử nghiệm đầu tiên</Button>}>Chọn một giả định quan trọng và nghĩ cách kiểm tra trong 7–14 ngày với chi phí nhỏ.</Empty>
  return <>{bar}{list.length ? <ul className="grid gap-3">{list.map((e) => {
    const late = !experimentDone(e) && e.end_on && e.end_on < today()
    return <li key={e.id} ref={e.id === focus ? ref : undefined} className={cn('card p-4 sm:p-5', e.id === focus && 'border-brand')}>
      <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-semibold">{e.title}</h3><div className="flex items-center gap-1"><Select aria-label={`Trạng thái của ${e.title}`} className="w-44" value={e.status} onChange={(status) => db.update('experiments', e.id, { status: status as Experiment['status'] })} options={opts(EXP_STATUS)} /><RecordActions table="experiments" row={e} /></div></div>
      {e.hypothesis && <p className="mt-1 max-w-[80ch] whitespace-pre-line">{e.hypothesis}</p>}
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {([['Ngưỡng thành công', e.success_metric], ['Điều kiện dừng', e.kill_criteria], ['Thời gian', e.start_on || e.end_on ? `${fmtDate(e.start_on)} – ${fmtDate(e.end_on)}` : ''], ['Ngân sách', e.budget != null ? vnd(e.budget) : '']] as const).map(([k, v]) => v && <div key={k}><dt className="text-mute">{k}</dt><dd>{v}</dd></div>)}
      </dl>
      {(e.result || e.lesson) && <div className="mt-3 rounded-xl bg-soft p-3 text-sm">{e.result && <p><b>Kết quả:</b> {e.result}</p>}{e.lesson && <p><b>Bài học:</b> {e.lesson}</p>}</div>}
      <div className="mt-3 flex flex-wrap items-center gap-2">{late && <Badge tone="gold">Quá hạn {diffDays(today(), e.end_on!)} ngày, nên chốt kết luận</Badge>}<ArticleChip slug={e.article_slug} />{e.opportunity_id && db.get('leverage_opportunities', e.opportunity_id) ? <LinkChip table="leverage_opportunities" id={e.opportunity_id} /> : <Button sm variant="outline" onClick={() => toOpp(e)}><Radar className="size-4" />Gắn thành cơ hội</Button>}<Tags tags={e.tags} /></div>
    </li>
  })}</ul> : active && <Empty title="Không có thử nghiệm phù hợp" />}</>
}
