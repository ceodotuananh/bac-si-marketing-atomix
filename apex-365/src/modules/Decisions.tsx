import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useTable } from '@/data/store'
import { DECISION_STATUS, DECISION_TYPE } from '@/data/specs'
import { brier, calibration, processQuality, quadrant, reviewed, type Quadrant } from '@/lib/metrics'
import { avg, nf } from '@/lib/utils'
import { fmtDate, today } from '@/lib/dates'
import { Badge, Button, Card, Empty, Page, Stat, Term } from '@/components/ui'
import { openEditor, RecordActions, useFilter } from '@/components/records'
import { Trend } from '@/components/charts'

export function QuadrantGrid() {
  const rs = reviewed(useTable('decisions'), useTable('decision_outcomes'))
  const n = (q: Quadrant) => rs.filter((r) => quadrant(r.d, r.o) === q).length
  const cell = (q: Quadrant, name: string, vi: string) => <div className="rounded-xl bg-soft p-3"><p className="text-xl font-semibold">{n(q)}</p><p className="font-medium">{name}</p><p className="text-[13px] text-mute">{vi}</p></div>
  return <div className="grid grid-cols-2 gap-2">{cell('earned', 'Xứng đáng', 'Quy trình tốt, kết quả tốt')}{cell('unlucky', 'Không may', 'Quy trình tốt, kết quả xấu: giữ quy trình')}{cell('lucky', 'Ăn may', 'Quy trình kém, kết quả tốt: đừng nhân rộng')}{cell('deserved', 'Hệ quả tất yếu', 'Quy trình kém, kết quả xấu: sửa quy trình')}</div>
}
export function Calibration() {
  const rs = reviewed(useTable('decisions'), useTable('decision_outcomes')), c = calibration(rs), b = brier(rs)
  return <><Trend height={200} domain={[0, 100]} unit="%" empty="Đánh giá lại các quyết định có ghi xác suất để thấy bạn quá tự tin hay quá dè dặt." data={c.filter((x) => x.n).map((x) => ({ label: x.label, predicted: x.predicted, actual: x.actual }))} series={[{ key: 'predicted', name: 'Dự đoán' }, { key: 'actual', name: 'Thực tế' }]} />{b != null && <p className="text-sm text-mute">Brier score {nf(b, 2)} <Term k="Brier score" /> trên {rs.filter((r) => r.d.probability != null).length} dự báo.</p>}</>
}
export default function Decisions() {
  const rows = useTable('decisions'), outs = useTable('decision_outcomes'), rs = reviewed(rows, outs)
  const by = new Map(outs.map((o) => [o.decision_id, o]))
  const { list, bar, active } = useFilter([...rows].sort((a, b) => b.created_at.localeCompare(a.created_at)), { text: (r) => [r.title, r.goal, r.evidence, r.final_choice, r.rationale, r.tags], status: { get: (r) => r.status, options: DECISION_STATUS }, date: (r) => r.decided_on, csv: 'decisions' })
  const q = avg(rows.map((d) => processQuality(d, by.get(d.id))))
  const due = rows.filter((d) => d.status === 'decided' && d.review_on && d.review_on <= today()).length
  const add = <Button onClick={() => openEditor('decisions')}><Plus className="size-4" />Quyết định mới</Button>
  return (
    <Page title="Decision Engine" vi="Ghi lại suy nghĩ trước khi biết kết quả, rồi học từ cả hai." action={add}
      help="Ghi mục tiêu, phương án, bằng chứng và xác suất ngay lúc quyết định. Đến ngày đánh giá lại, chấm quy trình trước rồi mới nhập kết quả. Điểm chất lượng chỉ dựa vào quy trình và thông tin lúc đó, không dựa vào may rủi. Quyết định Type 2 nên làm nhanh, chỉ cần vài trường.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Tổng quyết định" value={rows.length} /><Stat label="Chất lượng quy trình" value={q == null ? '—' : `${Math.round(q)}/100`} hint="Không tính kết quả" /><Stat label="Đã đánh giá" value={rs.length} /><Stat label="Đến hạn đánh giá" value={due} /></div>
      {rows.length > 0 && bar}
      {list.length ? <div className="card overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="text-left text-mute"><tr className="border-b border-line">{['Quyết định', 'Loại', 'Trạng thái', 'Quy trình', 'Đánh giá lại', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{list.map((d) => <tr key={d.id} className="border-b border-line last:border-0"><td className="px-4 py-2.5"><Link to={`/decisions/${d.id}`} className="font-semibold hover:text-brand">{d.title}</Link>{d.final_choice && <span className="block text-mute">{d.final_choice}</span>}</td><td className="whitespace-nowrap px-4">{DECISION_TYPE[d.decision_type].split(' (')[0]}</td><td className="px-4"><Badge tone={d.status === 'reviewed' ? 'brand' : d.status === 'decided' ? 'gold' : 'neutral'}>{DECISION_STATUS[d.status]}</Badge></td><td className="px-4 font-medium">{processQuality(d, by.get(d.id))}</td><td className="whitespace-nowrap px-4">{fmtDate(d.review_on)}</td><td className="px-2 text-right"><RecordActions table="decisions" row={d} /></td></tr>)}</tbody></table></div>
        : active ? <Empty title="Không có quyết định phù hợp" /> : <Empty title="Chưa ghi quyết định nào" action={add}>Bắt đầu với một quyết định đang treo hơn hai tuần. Nếu là Type 2, bạn có thể chốt ngay hôm nay.</Empty>}
      {rows.length > 0 && <div className="grid gap-4 lg:grid-cols-2"><Card title="Quy trình và kết quả"><QuadrantGrid /></Card><Card title={<>Độ chuẩn dự báo <Term k="Calibration" /></>}><Calibration /></Card></div>}
    </Page>
  )
}
