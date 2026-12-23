import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Check as Ok, Minus } from 'lucide-react'
import { db, useTable } from '@/data/store'
import type { DecisionOutcome } from '@/data/types'
import { make } from '@/data/defaults'
import { DECISION_STATUS, DECISION_TYPE, RESULT } from '@/data/specs'
import { PROCESS_CHECKS, processQuality, quadrant } from '@/lib/metrics'
import { fmtDate, today } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { Badge, Button, Card, Dialog, Empty, Field, LinkButton, Notice, Page, Range, Select, Textarea, toast } from '@/components/ui'
import { LinkChip, Links, openEditor, opts, RecordActions } from '@/components/records'

const QUAD = { earned: 'Xứng đáng: quy trình tốt và kết quả tốt. Giữ và nhân rộng quy trình này.', unlucky: 'Không may: quy trình tốt nhưng kết quả xấu. Đừng vội đổi quy trình chỉ vì một lần.', lucky: 'Ăn may: kết quả tốt dù quy trình yếu. Đừng nhân rộng trước khi hiểu nguyên nhân.', deserved: 'Hệ quả của quy trình: hãy sửa bước còn thiếu trước quyết định tiếp theo.' }
export default function DecisionPage() {
  const { id } = useParams(), go = useNavigate()
  const d = useTable('decisions').find((x) => x.id === id), o = useTable('decision_outcomes').find((x) => x.decision_id === id)
  const [rev, setRev] = useState(false)
  if (!d) return <Empty title="Không tìm thấy quyết định" action={<LinkButton to="/decisions">Về Decision Engine</LinkButton>} />
  const score = processQuality(d, o), quad = o && quadrant(d, o)
  const early = d.review_on && d.review_on > today()
  const sec = (k: string, v: string) => v.trim() && <div><h3 className="text-sm text-mute">{k}</h3><p className="mt-0.5 whitespace-pre-line">{v}</p></div>
  return (
    <Page title={d.title} vi={`${DECISION_TYPE[d.decision_type]}, tạo ngày ${fmtDate(d.created_at)}`} action={<><RecordActions table="decisions" row={d} afterTrash={() => go('/decisions')} />{d.status === 'open' ? <Button onClick={() => openEditor('decisions', { id: d.id })}>Chốt quyết định</Button> : <Button variant={o ? 'outline' : 'primary'} onClick={() => setRev(true)}>{o ? 'Sửa đánh giá' : 'Đánh giá lại'}</Button>}</>}>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid min-w-0 content-start gap-4">
          <Card title="Quyết định" action={<Badge tone={d.status === 'reviewed' ? 'brand' : d.status === 'decided' ? 'gold' : 'neutral'}>{DECISION_STATUS[d.status]}</Badge>}>
            {d.final_choice ? <p className="text-lg font-semibold">{d.final_choice}</p> : <p className="text-mute">Chưa chốt phương án.</p>}
            <div className="mt-3 grid gap-3">{sec('Lý do', d.rationale)}{sec('Mục tiêu', d.goal)}</div>
          </Card>
          {d.options.length > 0 && <Card title="Các phương án"><div className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm"><thead className="text-left text-mute"><tr>{['Phương án', 'Được', 'Mất'].map((h) => <th key={h} className="pb-2 pr-4 font-medium">{h}</th>)}</tr></thead><tbody>{d.options.map((x, i) => <tr key={i} className="border-t border-line align-top"><td className="py-2 pr-4 font-medium">{x.name}</td><td className="py-2 pr-4">{x.upside || '—'}</td><td className="py-2">{x.downside || '—'}</td></tr>)}</tbody></table></div></Card>}
          {(d.evidence || d.assumptions || d.upside || d.downside || d.opportunity_cost) && <Card title="Cơ sở lúc quyết định"><div className="grid gap-4 md:grid-cols-2">{sec('Bằng chứng', d.evidence)}{sec('Giả định', d.assumptions)}{sec('Upside', d.upside)}{sec('Downside', d.downside)}{sec('Chi phí cơ hội', d.opportunity_cost)}</div></Card>}
          {o && <Card title="Dự đoán và thực tế"><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl bg-soft p-4"><p className="text-sm text-mute">Dự đoán lúc quyết định</p><p className="text-lg font-semibold">{d.probability != null ? `${d.probability}% thành công` : 'Không ghi xác suất'}</p><p className="text-sm">{d.upside}</p></div><div className="rounded-xl bg-soft p-4"><p className="text-sm text-mute">Thực tế, {fmtDate(o.reviewed_on)}</p><p className="text-lg font-semibold">{RESULT[o.result]}</p><p className="whitespace-pre-line text-sm">{o.actual_result}</p></div></div>
            {quad && <div className="mt-3"><Notice>{QUAD[quad]}</Notice></div>}<div className="mt-3 grid gap-3">{sec('Phần may rủi', o.luck_factor)}{sec('Bài học', o.lesson)}</div></Card>}
        </div>
        <aside className="grid content-start gap-4">
          <Card title="Chất lượng quy trình"><p className="text-3xl font-semibold">{score}<span className="text-base font-normal text-mute">/100</span></p><p className="mb-3 text-[13px] text-mute">{o ? 'Trung bình của mức đầy đủ và phần tự chấm. Kết quả không được tính vào điểm.' : 'Theo mức đầy đủ của quy trình.'}</p>
            <ul className="grid gap-1.5 text-sm">{PROCESS_CHECKS.map((c) => { const ok = c.ok(d); return <li key={c.label} className={cn('flex items-center gap-2', !ok && 'text-mute')}>{ok ? <Ok className="size-4 text-brand" aria-label="Có" /> : <Minus className="size-4" aria-label="Chưa có" />}{c.label}</li> })}</ul>
            {d.decision_type === 'type2' && score < 60 && <p className="mt-3 text-[13px] text-mute">Đây là Type 2. Không cần điền đủ mọi mục nếu chi phí quay lại thấp.</p>}</Card>
          <Card title="Mốc thời gian"><dl className="grid grid-cols-2 gap-2 text-sm"><dt className="text-mute">Quyết định</dt><dd>{fmtDate(d.decided_on)}</dd><dt className="text-mute">Đánh giá lại</dt><dd>{fmtDate(d.review_on)}</dd><dt className="text-mute">Mức đảo ngược</dt><dd>{d.reversibility ?? '—'}/10</dd></dl>{early && !o && <p className="mt-2 text-[13px] text-mute">Chưa đến hạn, nhưng bạn có thể đánh giá sớm nếu đã có kết quả.</p>}</Card>
          <Links empty="Chưa liên kết với dự án, cơ hội hay phiên phân tích nào.">{[d.project_id && <LinkChip key="p" table="projects" id={d.project_id} />, d.opportunity_id && <LinkChip key="o" table="leverage_opportunities" id={d.opportunity_id} />, d.thinking_session_id && <LinkChip key="t" table="thinking_sessions" id={d.thinking_session_id} />]}</Links>
        </aside>
      </div>
      {rev && <Review did={d.id} o={o} close={() => setRev(false)} />}
    </Page>
  )
}
function Review({ did, o, close }: { did: string; o?: DecisionOutcome; close: () => void }) {
  const [v, setV] = useState<DecisionOutcome>(() => o ?? make('decision_outcomes', db.userId, { decision_id: did }))
  const [step, setStep] = useState(1)
  const set = (p: Partial<DecisionOutcome>) => setV({ ...v, ...p })
  const save = () => {
    if (o) db.update('decision_outcomes', o.id, v); else db.insert('decision_outcomes', v)
    db.update('decisions', did, { status: 'reviewed' }); toast('Đã lưu đánh giá.'); close()
  }
  const r = (k: 'info_quality' | 'reasoning_quality' | 'alternatives_quality', label: string) => <Field label={label}>{(id) => <Range id={id} max={5} value={v[k]} onChange={(x) => set({ [k]: x })} />}</Field>
  return (
    <Dialog open wide onClose={close} title={step === 1 ? 'Bước 1/2: Chấm quy trình trước' : 'Bước 2/2: Kết quả thực tế'} footer={step === 1 ? <Button onClick={() => setStep(2)}>Tiếp tục</Button> : <><Button variant="outline" onClick={() => setStep(1)}>Quay lại</Button><Button onClick={save}>Lưu đánh giá</Button></>}>
      {step === 1 ? <div className="grid gap-4"><p>Tạm quên kết quả. Với thông tin có được <b>tại thời điểm đó</b>, bạn chấm quy trình thế nào? (1 = yếu, 5 = tốt)</p>{r('info_quality', 'Chất lượng thông tin có thể thu thập lúc đó')}{r('reasoning_quality', 'Lập luận hợp lý, có xét rủi ro')}{r('alternatives_quality', 'Đã cân nhắc phương án thay thế thật')}</div>
        : <div className="grid gap-4"><Field label="Kết quả">{(id) => <Select id={id} value={v.result} onChange={(x) => set({ result: x as DecisionOutcome['result'] })} options={opts(RESULT)} />}</Field><Field label="Điều đã thực sự xảy ra">{(id) => <Textarea id={id} value={v.actual_result} onChange={(e) => set({ actual_result: e.target.value })} />}</Field><Field label="Phần nào do may rủi?">{(id) => <Textarea id={id} rows={2} value={v.luck_factor} onChange={(e) => set({ luck_factor: e.target.value })} />}</Field><Field label="Bài học">{(id) => <Textarea id={id} value={v.lesson} onChange={(e) => set({ lesson: e.target.value })} />}</Field></div>}
    </Dialog>
  )
}
