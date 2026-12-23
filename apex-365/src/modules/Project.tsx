import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Layers, Plus, Scale, X } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { LEVERAGE_TYPE, PROJECT_TYPE, STAGES } from '@/data/specs'
import type { ProjectTask, Stage } from '@/data/types'
import { vnd } from '@/lib/utils'
import { fmtDate, today } from '@/lib/dates'
import { Button, Card, Check, DateInput, Empty, Field, IconButton, Input, LinkButton, NumberInput, Page, Progress, Select, Textarea, toast } from '@/components/ui'
import { LinkChip, Links, openEditor, opts, RecordActions } from '@/components/records'
import { setStage } from './Business'

export default function ProjectPage() {
  const { id } = useParams(), go = useNavigate()
  const p = useTable('projects').find((x) => x.id === id)
  const tasks = useTable('project_tasks').filter((x) => x.project_id === id).sort((a, b) => a.position - b.position)
  const assets = useTable('assets').filter((x) => x.project_id === id), decisions = useTable('decisions').filter((x) => x.project_id === id)
  if (!p) return <Empty title="Không tìm thấy dự án" action={<LinkButton to="/business">Về Business OS</LinkButton>} />
  const set = (patch: object) => db.update('projects', p.id, patch)
  const info: [string, string][] = [['Vấn đề', p.problem], ['Bối cảnh', p.context], ['Giá trị tạo ra', p.value_created], ['Khách hàng mục tiêu', p.target_customer], ['Đòn bẩy sử dụng', p.leverage_used.map((l) => LEVERAGE_TYPE[l as keyof typeof LEVERAGE_TYPE]).join(', ')], ['Nguồn lực', p.resources], ['Rủi ro', p.risks], ['KPI', p.kpi]]
  const profit = p.actual_revenue != null ? p.actual_revenue - (p.cost ?? 0) : null
  return (
    <Page title={p.title} vi={PROJECT_TYPE[p.project_type as keyof typeof PROJECT_TYPE]} action={<><RecordActions table="projects" row={p} afterTrash={() => go('/business')} /><Select aria-label="Giai đoạn" className="w-40" value={p.stage} onChange={(s) => setStage(p, s as Stage)} options={opts(STAGES)} /></>}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="grid min-w-0 content-start gap-4">
          <Card title="Mục tiêu"><p className="whitespace-pre-line">{p.goal || <span className="text-mute">Chưa có mục tiêu. Bấm Sửa để bổ sung.</span>}</p>{tasks.length > 0 && <div className="mt-3"><Progress value={tasks.filter((t) => t.done).length / tasks.length} label="Tiến độ dự án" /><p className="mt-1 text-[13px] text-mute">{tasks.filter((t) => t.done).length}/{tasks.length} hạng mục hoàn thành</p></div>}</Card>
          <TaskList pid={p.id} kind="milestone" title="Milestones" empty="Chia dự án thành 3–5 mốc có thể kiểm tra được." rows={tasks.filter((t) => t.kind === 'milestone')} />
          <TaskList pid={p.id} kind="task" title="Việc cần làm" empty="Chỉ thêm việc cho mốc gần nhất." rows={tasks.filter((t) => t.kind === 'task')} />
          {info.some(([, v]) => v) && <Card title="Thông tin dự án"><dl className="grid gap-4 md:grid-cols-2">{info.map(([k, v]) => v && <div key={k}><dt className="text-sm text-mute">{k}</dt><dd className="whitespace-pre-line">{v}</dd></div>)}</dl></Card>}
          <Card title="Kết quả và bài học"><div className="grid gap-4 md:grid-cols-2"><Field label="Kết quả thực tế">{(i) => <Textarea id={i} value={p.results} onChange={(e) => set({ results: e.target.value })} />}</Field><Field label="Lessons Learned" hint="Điều gì sẽ làm khác đi nếu bắt đầu lại?">{(i) => <Textarea id={i} value={p.lessons} onChange={(e) => set({ lessons: e.target.value })} />}</Field></div></Card>
        </div>
        <aside className="grid content-start gap-4">
          <Card title="Tài chính"><dl className="grid grid-cols-2 gap-2 text-sm"><dt className="text-mute">Chi phí</dt><dd>{vnd(p.cost)}</dd><dt className="text-mute">Doanh thu dự kiến</dt><dd>{vnd(p.expected_revenue)}</dd>{profit != null && <><dt className="text-mute">Chênh lệch thực tế</dt><dd className="font-semibold">{vnd(profit)}</dd></>}</dl><Field label="Doanh thu thực tế (₫)" className="mt-3">{(i) => <NumberInput id={i} value={p.actual_revenue} onChange={(actual_revenue) => set({ actual_revenue })} />}</Field></Card>
          <Card title="Thời gian"><dl className="grid grid-cols-2 gap-2 text-sm"><dt className="text-mute">Bắt đầu</dt><dd>{fmtDate(p.start_on)}</dd><dt className="text-mute">Hạn</dt><dd>{fmtDate(p.due_on)}</dd></dl></Card>
          <Card title="Tạo từ dự án"><div className="grid gap-2"><Button variant="outline" onClick={() => openEditor('assets', { preset: { project_id: p.id, description: p.results, created_on: today() } })}><Layers className="size-4" />Lưu tài sản</Button><Button variant="outline" onClick={() => openEditor('decisions', { preset: { project_id: p.id, goal: p.goal } })}><Scale className="size-4" />Ghi quyết định</Button></div></Card>
          <Links empty="Chưa có liên kết.">{[p.opportunity_id && <LinkChip key="o" table="leverage_opportunities" id={p.opportunity_id} />, p.experiment_id && <LinkChip key="e" table="experiments" id={p.experiment_id} />, ...assets.map((a) => <LinkChip key={a.id} table="assets" id={a.id} />), ...decisions.map((a) => <LinkChip key={a.id} table="decisions" id={a.id} />)]}</Links>
        </aside>
      </div>
    </Page>
  )
}
function TaskList({ pid, kind, title, empty, rows }: { pid: string; kind: ProjectTask['kind']; title: string; empty: string; rows: ProjectTask[] }) {
  const [v, setV] = useState(''), [due, setDue] = useState<string | null>(null)
  const add = () => { if (!v.trim()) return; db.insert('project_tasks', { project_id: pid, kind, title: v.trim(), due_on: due, position: Date.now() % 2e9 }); setV(''); setDue(null) }
  return (
    <Card title={title}>
      {rows.length ? <ul className="grid">{rows.map((t) => <li key={t.id} className="flex items-start gap-2"><Check className="min-w-0 flex-1" checked={t.done} onChange={(done) => db.update('project_tasks', t.id, { done, done_on: done ? today() : null })}>{t.title}{t.due_on && <span className={`block text-[13px] ${!t.done && t.due_on < today() ? 'text-danger' : 'text-mute'}`}>{!t.done && t.due_on < today() ? 'Quá hạn ' : 'Hạn '}{fmtDate(t.due_on)}</span>}</Check><IconButton label={`Xoá ${t.title}`} onClick={() => { db.trash('project_tasks', t.id); toast('Đã xoá.', { undo: () => db.restore('project_tasks', t.id) }) }}><X className="size-4" /></IconButton></li>)}</ul> : <p className="text-sm text-mute">{empty}</p>}
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); add() }}><Input aria-label={`Thêm vào ${title}`} placeholder="Tên hạng mục" className="min-w-0 flex-1 basis-48" value={v} onChange={(e) => setV(e.target.value)} /><div className="w-40"><DateInput aria-label="Hạn" value={due} onChange={setDue} /></div><Button type="submit" variant="outline"><Plus className="size-4" />Thêm</Button></form>
    </Card>
  )
}
