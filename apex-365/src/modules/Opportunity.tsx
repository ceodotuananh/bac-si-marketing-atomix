import { useNavigate, useParams } from 'react-router-dom'
import { Briefcase, FlaskConical, Scale } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { CRITERIA, LEVERAGE_TYPE, OPP_STATUS } from '@/data/specs'
import { leverageIndex, leverageL } from '@/lib/metrics'
import { nf } from '@/lib/utils'
import type { Opportunity, OppStatus } from '@/data/types'
import { Button, Card, Empty, Field, LinkButton, Notice, Page, Range, Select, toast } from '@/components/ui'
import { ArticleChip, LinkChip, Links, openEditor, opts, RecordActions } from '@/components/records'
import { RadarView } from '@/components/charts'
import { Disclaimer, radarData } from './Leverage'

const ADVICE: Record<(typeof CRITERIA)[number]['k'], string> = {
  impact: 'Tác động thấp: tìm khách hàng hoặc vấn đề lớn hơn trước khi tối ưu cách làm.', scalability: 'Khó mở rộng: tách phần phụ thuộc vào giờ làm của bạn, thử biến nó thành mẫu hoặc phần mềm.',
  repeatability: 'Khó lặp lại: viết quy trình cho một lần làm rồi nhờ người khác thử làm theo.', compounding: 'Ít tích luỹ: hỏi xem mỗi lần làm để lại dữ liệu, nội dung, quan hệ hay phương pháp nào dùng lại được.',
  risk_control: 'Rủi ro chưa được chặn: đặt mức lỗ tối đa bằng tiền và thời gian trước khi bắt đầu.', time_efficiency: 'Tốn thời gian: thu nhỏ thành bản thử trong 7–14 ngày.',
}
function recommend(o: Opportunity) {
  const i = leverageIndex(o), weak = CRITERIA.filter((c) => o[c.k] <= 4)
  if (o.risk_control <= 3) return 'Chưa nên dồn lực. Hãy giới hạn rủi ro trước, vì một khoản lỗ không chịu nổi sẽ xoá mọi lợi thế khác.'
  if (i >= 75) return 'Đáng thử trước. Thiết kế một thử nghiệm nhỏ trong 14 ngày để kiểm tra giả định yếu nhất.'
  if (i >= 55) return `Có tiềm năng. ${weak.length ? `Cải thiện ${weak.map((c) => c.label).join(', ')} rồi thử nhỏ.` : 'Thử nhỏ để có bằng chứng thay cho điểm tự chấm.'}`
  return 'Để sau, trừ khi bạn tìm được cách nâng rõ rệt một tiêu chí yếu.'
}
export default function OpportunityPage() {
  const { id } = useParams(), go = useNavigate()
  const o = useTable('leverage_opportunities').find((x) => x.id === id)
  const exps = useTable('experiments').filter((x) => x.opportunity_id === id), projects = useTable('projects').filter((x) => x.opportunity_id === id), decisions = useTable('decisions').filter((x) => x.opportunity_id === id)
  if (!o) return <Empty title="Không tìm thấy cơ hội" action={<LinkButton to="/leverage">Về Leverage Radar</LinkButton>} />
  const sorted = [...CRITERIA].sort((a, b) => o[b.k] - o[a.k]), strong = sorted.filter((c) => o[c.k] >= 7), weak = sorted.filter((c) => o[c.k] <= 4).reverse()
  const toExp = () => openEditor('experiments', { preset: { title: `Thử nghiệm: ${o.title}`, hypothesis: o.description, method: o.next_step, kill_criteria: o.max_loss, opportunity_id: o.id, article_slug: o.article_slug }, onSaved: () => { if (['idea', 'evaluating'].includes(o.status)) db.update('leverage_opportunities', o.id, { status: 'testing' }) } })
  const toProject = () => openEditor('projects', { preset: { title: o.title, goal: o.description, leverage_used: [o.leverage_type], risks: o.max_loss, opportunity_id: o.id, experiment_id: exps.find((e) => e.status === 'success')?.id ?? null, stage: exps.some((e) => e.status === 'success') ? 'validated' : 'idea' }, onSaved: (p) => go(`/business/${p.id}`) })
  return (
    <Page title={o.title} vi={`${LEVERAGE_TYPE[o.leverage_type as keyof typeof LEVERAGE_TYPE]} Leverage`} action={<><RecordActions table="leverage_opportunities" row={o} afterTrash={() => go('/leverage')} /><Button variant="outline" onClick={toExp}><FlaskConical className="size-4" />Tạo thử nghiệm</Button><Button onClick={toProject}><Briefcase className="size-4" />Tạo dự án</Button></>}>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Radar sáu tiêu chí"><RadarView data={radarData(o)} height={300} /><div className="flex flex-wrap items-baseline justify-center gap-x-8 gap-y-1 text-center"><p><span className="text-3xl font-semibold">{leverageIndex(o)}</span><span className="text-mute">/100 Leverage Index</span></p><p className="text-mute">L = {nf(leverageL(o), 1)}</p><p className="text-mute">Tổng điểm {CRITERIA.reduce((n, c) => n + o[c.k], 0)}/60</p></div><div className="mt-3"><Disclaimer /></div></Card>
        <Card title="Chấm điểm"><div className="grid gap-3">{CRITERIA.map((c) => <Field key={c.k} label={`${c.label} (${c.vi})`} term={c.label}>{(i) => <Range id={i} value={o[c.k]} onChange={(v) => db.update('leverage_opportunities', o.id, { [c.k]: v })} />}</Field>)}</div></Card>
      </div>
      <Notice>{recommend(o)}</Notice>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Điểm mạnh">{strong.length ? <ul className="grid gap-1">{strong.map((c) => <li key={c.k}>{c.label}: {o[c.k]}/10</li>)}</ul> : <p className="text-sm text-mute">Chưa có tiêu chí nào từ 7 điểm.</p>}</Card>
        <Card title="Điểm yếu và cách xử lý" className="lg:col-span-2">{weak.length ? <ul className="grid gap-2">{weak.map((c) => <li key={c.k}><b>{o[c.k]}/10</b> {ADVICE[c.k]}</li>)}</ul> : <p className="text-sm text-mute">Không có tiêu chí nào từ 4 điểm trở xuống. Hãy tự hỏi mình có chấm quá rộng tay không.</p>}</Card>
        <Card title="Mô tả" className="lg:col-span-2"><p className="whitespace-pre-line">{o.description || <span className="text-mute">Chưa có mô tả.</span>}</p><dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-mute">Mức lỗ tối đa chấp nhận</dt><dd>{o.max_loss || '—'}</dd></div><div><dt className="text-mute">Bước tiếp theo</dt><dd>{o.next_step || '—'}</dd></div></dl></Card>
        <Card title="Trạng thái"><Select aria-label="Trạng thái" value={o.status} onChange={(s) => { db.update('leverage_opportunities', o.id, { status: s as OppStatus }); toast('Đã đổi trạng thái.') }} options={opts(OPP_STATUS)} /><Button variant="outline" className="mt-3" onClick={() => openEditor('decisions', { preset: { title: `Có theo đuổi ${o.title} không?`, goal: o.description, downside: o.max_loss, opportunity_id: o.id } })}><Scale className="size-4" />Ghi quyết định</Button></Card>
      </div>
      <Links empty="Cơ hội này chưa nối với bài học, thử nghiệm hay dự án nào.">{[<ArticleChip key="a" slug={o.article_slug} />, o.thinking_session_id && <LinkChip key="t" table="thinking_sessions" id={o.thinking_session_id} />, ...exps.map((e) => <LinkChip key={e.id} table="experiments" id={e.id} />), ...projects.map((e) => <LinkChip key={e.id} table="projects" id={e.id} />), ...decisions.map((e) => <LinkChip key={e.id} table="decisions" id={e.id} />)]}</Links>
    </Page>
  )
}
