import { Link, useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { THINK_STATUS } from '@/data/specs'
import { LENSES, thinkingDepth } from '@/lib/metrics'
import { fmtDate } from '@/lib/dates'
import { Badge, Button, Empty, Page, Progress } from '@/components/ui'
import { RecordActions, Tags, useFilter } from '@/components/records'

export default function Thinking() {
  const rows = useTable('thinking_sessions'), go = useNavigate()
  const { list, bar, active } = useFilter([...rows].sort((a, b) => b.updated_at.localeCompare(a.updated_at)), { text: (r) => [r.title, r.problem, r.context, r.goal, r.tags], status: { get: (r) => r.status, options: THINK_STATUS }, csv: 'thinking' })
  const create = () => go(`/thinking/${db.insert('thinking_sessions', {}).id}`)
  const btn = <Button onClick={create}><Plus className="size-4" />Phiên phân tích mới</Button>
  return (
    <Page title="Thinking OS" vi="Phân tích một vấn đề qua 10 lăng kính rồi chốt hành động." action={btn}
      help="Bắt đầu bằng cách mô tả vấn đề, mục tiêu và giả định. Không cần điền đủ 10 lăng kính: chọn 3–4 lăng kính hợp với vấn đề, rồi mở Synthesis để gom ý và chuyển thành quyết định, thử nghiệm hoặc cơ hội. Mọi nội dung tự lưu.">
      {rows.length > 0 && bar}
      {list.length ? <ul className="grid gap-3 md:grid-cols-2">{list.map((t) => {
        const d = thinkingDepth(t)
        return <li key={t.id} className="card p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2"><Link to={`/thinking/${t.id}`} className="min-w-0 font-semibold hover:text-brand">{t.title || t.problem || 'Phiên chưa đặt tên'}</Link><Badge tone={t.status === 'done' ? 'brand' : 'neutral'}>{THINK_STATUS[t.status]}</Badge></div>
          {t.goal && <p className="mt-1 line-clamp-2 text-sm text-mute">{t.goal}</p>}
          <div className="mt-3"><Progress value={d} label="Số lăng kính đã dùng" /></div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-mute"><span>{Math.round(d * LENSES.length)}/10 lăng kính, {fmtDate(t.updated_at)}</span><RecordActions table="thinking_sessions" row={t} onEdit={() => go(`/thinking/${t.id}`)} /></div><Tags tags={t.tags} />
        </li>
      })}</ul> : active ? <Empty title="Không có phiên phù hợp" /> : <Empty title="Chưa có phiên phân tích" action={btn}>Chọn vấn đề đang chiếm nhiều suy nghĩ nhất của bạn tuần này. Một phiên tốt mất khoảng 20–30 phút.</Empty>}
    </Page>
  )
}
