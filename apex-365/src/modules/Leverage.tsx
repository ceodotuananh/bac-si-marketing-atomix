import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useTable } from '@/data/store'
import { CRITERIA, LEVERAGE_TYPE, OPP_STATUS } from '@/data/specs'
import { leverageIndex, leverageL } from '@/lib/metrics'
import { nf } from '@/lib/utils'
import type { Opportunity } from '@/data/types'
import { Badge, Button, Card, Empty, Notice, Page, Progress, Select, Term } from '@/components/ui'
import { openEditor, RecordActions, useFilter } from '@/components/records'
import { RadarView } from '@/components/charts'

export const radarData = (o: Opportunity) => CRITERIA.map((c) => ({ label: c.label, value: o[c.k] }))
export const Disclaimer = () => <p className="text-[13px] text-mute">Leverage Index là chỉ số sàng lọc nội bộ dựa trên điểm bạn tự chấm. Nó không phải xác suất thành công và chưa được kiểm chứng khoa học.</p>
export default function Leverage() {
  const rows = useTable('leverage_opportunities')
  const [sort, setSort] = useState('index')
  const { list, bar, active } = useFilter([...rows].sort((a, b) => (sort === 'index' ? leverageIndex(b) - leverageIndex(a) : b.created_at.localeCompare(a.created_at))), { text: (r) => [r.title, r.description, r.next_step, r.tags], status: { get: (r) => r.status, options: OPP_STATUS }, csv: 'leverage' })
  const live = rows.filter((r) => !r.archived && r.status !== 'rejected').sort((a, b) => leverageIndex(b) - leverageIndex(a)), top = live[0]
  const add = <Button onClick={() => openEditor('leverage_opportunities')}><Plus className="size-4" />Cơ hội mới</Button>
  return (
    <Page title="Leverage Radar" vi="Chấm cùng một thước đo để biết cơ hội nào đáng thử trước." action={add}
      help="Chấm 6 tiêu chí từ 1 đến 10, trong đó 10 luôn là tốt nhất. Công thức: L = (Impact × Scalability × Repeatability × Compounding) / (Risk × Time), với Risk = 11 − Risk Control và Time = 11 − Time Efficiency. L có thể từ 0,01 đến 10.000 nên được quy về thang 0–100 để dễ so sánh. Dùng thứ hạng để chọn thứ sẽ thử, không dùng để dự đoán thắng thua.">
      {top && <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card title="Danh sách ưu tiên"><ol className="grid gap-3">{live.slice(0, 5).map((o, i) => <li key={o.id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-2"><span className="text-mute">{i + 1}</span><Link to={`/leverage/${o.id}`} className="truncate font-medium hover:text-brand">{o.title}</Link><span className="font-semibold">{leverageIndex(o)}</span><span className="col-start-2 col-end-4"><Progress value={leverageIndex(o) / 100} label={`Leverage Index của ${o.title}`} /></span></li>)}</ol><div className="mt-4"><Disclaimer /></div></Card>
        <Card title={<Link to={`/leverage/${top.id}`} className="hover:text-brand">Đang dẫn đầu: {top.title}</Link>}><RadarView data={radarData(top)} height={250} /></Card>
      </div>}
      {rows.length > 0 && <><div className="grid gap-2">{bar}</div><Select aria-label="Sắp xếp" className="w-56" value={sort} onChange={setSort} options={[{ value: 'index', label: 'Leverage Index cao trước' }, { value: 'new', label: 'Mới nhất trước' }]} /></>}
      {list.length ? <div className="card overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="text-left text-mute"><tr className="border-b border-line"><th className="px-4 py-3 font-medium">Cơ hội</th><th className="px-3 font-medium">Dạng</th><th className="px-3 font-medium">Trạng thái</th><th className="px-3 text-right font-medium">L</th><th className="whitespace-nowrap px-3 text-right font-medium">Index <Term k="Leverage Index" /></th><th /></tr></thead>
        <tbody>{list.map((o) => <tr key={o.id} className="border-b border-line last:border-0"><td className="px-4 py-2.5"><Link to={`/leverage/${o.id}`} className="font-semibold hover:text-brand">{o.title}</Link>{o.next_step && <span className="block text-mute">{o.next_step}</span>}</td><td className="px-3">{LEVERAGE_TYPE[o.leverage_type as keyof typeof LEVERAGE_TYPE]}</td><td className="px-3"><Badge tone={['validated', 'scaling'].includes(o.status) ? 'brand' : o.status === 'testing' ? 'gold' : 'neutral'}>{OPP_STATUS[o.status]}</Badge></td><td className="px-3 text-right">{nf(leverageL(o), 1)}</td><td className="px-3 text-right font-semibold">{leverageIndex(o)}</td><td className="px-2 text-right"><RecordActions table="leverage_opportunities" row={o} /></td></tr>)}</tbody></table></div>
        : active ? <Empty title="Không có cơ hội phù hợp" /> : <Empty title="Chưa có cơ hội nào" action={add}>Nghĩ về một việc bạn làm lặp lại hằng tuần. Công nghệ, nội dung, con người, vốn hoặc sở hữu trí tuệ nào có thể khiến kết quả không còn phụ thuộc vào giờ của bạn?</Empty>}
      {rows.length === 0 && <Notice>Khi so sánh, hãy chấm nhiều cơ hội trong cùng một buổi để thước đo của bạn nhất quán.</Notice>}
    </Page>
  )
}
