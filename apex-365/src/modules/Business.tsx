import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { GOAL_STATUS, HORIZON, PROJECT_TYPE, STAGES } from '@/data/specs'
import type { Goal, Project, Stage } from '@/data/types'
import { cn, vnd } from '@/lib/utils'
import { fmtDate, periodOf, today } from '@/lib/dates'
import { Badge, Button, Card, Empty, NumberInput, Page, Progress, Select, Stat, Tabs, toast } from '@/components/ui'
import { openEditor, opts, RecordActions, Tags, useFilter } from '@/components/records'

export const setStage = (p: Project, stage: Stage) => {
  if (stage === p.stage) return
  db.update('projects', p.id, { stage })
  toast(stage === 'completed' ? 'Dự án hoàn thành. Hãy ghi kết quả, bài học và lưu tài sản tạo ra.' : `Đã chuyển sang ${STAGES[stage]}.`, { undo: () => db.update('projects', p.id, { stage: p.stage }) })
}
export default function Business() {
  const [sp, setSp] = useSearchParams()
  const tab = (sp.get('tab') as 'board' | 'list' | 'goals') ?? 'board'
  const rows = useTable('projects'), goals = useTable('goals'), tasks = useTable('project_tasks')
  const [type, setType] = useState('')
  const { list, bar, active } = useFilter(rows.filter((r) => !type || r.project_type === type), { text: (r) => [r.title, r.goal, r.problem, r.value_created, r.target_customer, r.tags], status: { get: (r) => r.stage, options: STAGES, label: 'Mọi giai đoạn' }, date: (r) => r.start_on, csv: 'projects' })
  const live = rows.filter((r) => !r.archived && r.stage !== 'completed')
  const late = tasks.filter((k) => !k.done && k.due_on && k.due_on < today() && live.some((p) => p.id === k.project_id)).length
  const addP = <Button onClick={() => openEditor('projects')}><Plus className="size-4" />Dự án mới</Button>
  const newGoal = () => openEditor('goals', { preset: { horizon: 'quarter', period_key: periodOf('quarter', today()).key } })
  return (
    <Page title="Business OS" vi="Từ ý tưởng đến hệ thống tự chạy, theo bảy giai đoạn." action={tab === 'goals' ? <Button onClick={newGoal}><Plus className="size-4" />Mục tiêu mới</Button> : addP}
      help="Kéo thẻ sang cột khác, hoặc dùng ô chọn trên thẻ khi dùng điện thoại hay bàn phím. Mở dự án để quản lý milestone, việc cần làm, doanh thu, bài học và tài sản sinh ra. Tab Mục tiêu nhận ưu tiên từ Quarterly và Annual Review.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Dự án đang chạy" value={live.length} /><Stat label="Việc quá hạn" value={late} /><Stat label="Doanh thu dự kiến" value={vnd(live.reduce((n, p) => n + (p.expected_revenue ?? 0), 0))} hint={`Chi phí ${vnd(live.reduce((n, p) => n + (p.cost ?? 0), 0))}`} /><Stat label="Doanh thu thực tế" value={vnd(rows.reduce((n, p) => n + (p.actual_revenue ?? 0), 0))} /></div>
      <Tabs label="Cách xem" value={tab} onChange={(t) => setSp({ tab: t }, { replace: true })} tabs={[{ id: 'board', label: 'Kanban' }, { id: 'list', label: 'Danh sách' }, { id: 'goals', label: `Mục tiêu (${goals.filter((g) => g.status === 'active' && !g.archived).length})` }]} />
      {tab === 'goals' ? <Goals rows={goals} add={newGoal} /> : !rows.length ? <Empty title="Chưa có dự án" action={addP}>Dự án tốt thường bắt đầu từ một thử nghiệm đã có bằng chứng. Bạn cũng có thể tạo dự án trực tiếp tại đây.</Empty> : <>
        {bar}<Select aria-label="Loại dự án" className="w-56" value={type} onChange={setType} options={[{ value: '', label: 'Mọi loại dự án' }, ...opts(PROJECT_TYPE)]} />
        {!list.length && active ? <Empty title="Không có dự án phù hợp" /> : tab === 'board' ? <Board list={list} /> :
          <div className="card overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="text-left text-mute"><tr className="border-b border-line">{['Dự án', 'Loại', 'Giai đoạn', 'Tiến độ', 'Hạn', 'Doanh thu dự kiến / thực tế', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead><tbody>{list.map((p) => { const k = tasks.filter((x) => x.project_id === p.id); return <tr key={p.id} className="border-b border-line last:border-0"><td className="px-4 py-2.5"><Link className="font-semibold hover:text-brand" to={`/business/${p.id}`}>{p.title}</Link></td><td className="px-4">{PROJECT_TYPE[p.project_type as keyof typeof PROJECT_TYPE]}</td><td className="px-4"><Badge>{STAGES[p.stage]}</Badge></td><td className="px-4">{k.length ? `${k.filter((x) => x.done).length}/${k.length}` : '—'}</td><td className="px-4">{fmtDate(p.due_on)}</td><td className="px-4">{vnd(p.expected_revenue)} / {vnd(p.actual_revenue)}</td><td className="px-2 text-right"><RecordActions table="projects" row={p} /></td></tr> })}</tbody></table></div>}
      </>}
    </Page>
  )
}
function Board({ list }: { list: Project[] }) {
  const tasks = useTable('project_tasks')
  const [over, setOver] = useState('')
  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6" tabIndex={0} role="group" aria-label="Bảng Kanban, cuộn ngang để xem các giai đoạn">
      {(Object.keys(STAGES) as Stage[]).map((s) => {
        const col = list.filter((p) => p.stage === s)
        return <section key={s} aria-label={STAGES[s]} onDragOver={(e) => { e.preventDefault(); setOver(s) }} onDragLeave={() => setOver('')} onDrop={(e) => { e.preventDefault(); setOver(''); const p = list.find((x) => x.id === e.dataTransfer.getData('text/plain')); if (p) setStage(p, s) }} className={cn('w-[260px] shrink-0 snap-start rounded-xl border bg-soft p-2.5', over === s ? 'border-brand' : 'border-transparent')}>
          <h2 className="mb-2 flex justify-between px-1 text-sm font-semibold">{STAGES[s]}<span className="font-normal text-mute">{col.length}</span></h2>
          <div className="grid min-h-16 content-start gap-2">{col.map((p) => {
            const k = tasks.filter((x) => x.project_id === p.id), done = k.filter((x) => x.done).length
            return <article key={p.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', p.id)} className="card cursor-grab p-3">
              <Link to={`/business/${p.id}`} draggable={false} className="font-semibold hover:text-brand">{p.title}</Link><p className="text-[13px] text-mute">{PROJECT_TYPE[p.project_type as keyof typeof PROJECT_TYPE]}{p.due_on && `, hạn ${fmtDate(p.due_on)}`}</p>
              {k.length > 0 && <div className="mt-2"><Progress value={done / k.length} label={`Tiến độ ${p.title}`} /></div>}
              <Select className="mt-2" aria-label={`Giai đoạn của ${p.title}`} value={p.stage} onChange={(v) => setStage(p, v as Stage)} options={opts(STAGES)} />
            </article>
          })}</div>
        </section>
      })}
    </div>
  )
}
function Goals({ rows, add }: { rows: Goal[]; add: () => void }) {
  const { list, bar, active } = useFilter([...rows].sort((a, b) => b.period_key.localeCompare(a.period_key)), { text: (r) => [r.title, r.metric, r.notes, r.tags], status: { get: (r) => r.status, options: GOAL_STATUS }, csv: 'goals' })
  if (!rows.length) return <Empty title="Chưa có mục tiêu" action={<Button onClick={add}>Tạo mục tiêu quý này</Button>}>Một mục tiêu tốt có thước đo và con số đích. Ưu tiên trong Quarterly Review có thể chuyển thẳng thành mục tiêu.</Empty>
  return <>{bar}{list.length ? <div className="grid gap-3 md:grid-cols-2">{list.map((g) => <Card key={g.id} title={g.title} action={<RecordActions table="goals" row={g} />}>
    <p className="text-sm text-mute">{HORIZON[g.horizon]} {g.period_key}{g.source_review && `, từ review ${g.source_review}`}</p>
    {g.target ? <div className="mt-3"><Progress value={(g.current ?? 0) / g.target} label={`Tiến độ ${g.title}`} /><div className="mt-2 flex items-center gap-2 text-sm"><div className="w-28"><NumberInput aria-label="Giá trị hiện tại" value={g.current} onChange={(current) => db.update('goals', g.id, { current })} /></div><span className="text-mute">trên {g.target} {g.metric}</span></div></div> : g.metric && <p className="mt-2 text-sm">Thước đo: {g.metric}</p>}
    {g.notes && <p className="mt-2 whitespace-pre-line text-sm">{g.notes}</p>}
    <div className="mt-3 flex items-center gap-2"><Select aria-label={`Trạng thái của ${g.title}`} className="w-44" value={g.status} onChange={(s) => db.update('goals', g.id, { status: s as Goal['status'] })} options={opts(GOAL_STATUS)} /><Tags tags={g.tags} /></div>
  </Card>)}</div> : active && <Empty title="Không có mục tiêu phù hợp" />}</>
}
