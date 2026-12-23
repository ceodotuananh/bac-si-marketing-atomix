import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ExternalLink, MousePointerClick, Plus } from 'lucide-react'
import { db, useTable } from '@/data/store'
import { ASSET_STATUS, ASSET_TYPE } from '@/data/specs'
import type { Asset } from '@/data/types'
import { cn, vnd } from '@/lib/utils'
import { addDays, dayOfTs, fmtDate, fmtMonth, lastMonths, monthOf, today } from '@/lib/dates'
import { Badge, Button, Card, Empty, Page, Progress, Select, Stat, toast } from '@/components/ui'
import { LinkChip, openEditor, opts, RecordActions, Tags, useFilter } from '@/components/records'
import { Bars, Columns } from '@/components/charts'

export const recordUse = (a: Asset) => {
  db.update('assets', a.id, { usage_count: a.usage_count + 1, last_used_on: today() })
  toast(`Đã ghi 1 lần dùng "${a.title}".`, { undo: () => db.update('assets', a.id, { usage_count: a.usage_count, last_used_on: a.last_used_on }) })
}
const needsUpgrade = (a: Asset) => a.status === 'needs_upgrade' || (a.status === 'active' && a.completeness < 60)
/** Chưa khai thác: có từ hơn 30 ngày mà chưa dùng, hoặc 90 ngày chưa dùng lại. */
const idle = (a: Asset) => a.status !== 'retired' && (a.usage_count === 0 ? a.created_on <= addDays(today(), -30) : !!a.last_used_on && a.last_used_on <= addDays(today(), -90))
export const assetsByMonth = (rows: Asset[], n = 12) => lastMonths(today(), n).map((m) => ({ label: fmtMonth(m).slice(0, 5) + m.slice(2, 4), value: rows.filter((a) => monthOf(a.created_on) === m).length }))
const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null)

export default function Compounding() {
  const all = useTable('assets'), rows = all.filter((a) => !a.archived)
  const [type, setType] = useState('')
  const focus = useSearchParams()[0].get('asset'), ref = useRef<HTMLLIElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'center' }) }, [focus])
  const { list, bar, active } = useFilter([...all].filter((a) => !type || a.asset_type === type).sort((a, b) => b.created_on.localeCompare(a.created_on)), { text: (r) => [r.title, r.description, r.use_value, r.tags], status: { get: (r) => r.status, options: ASSET_STATUS }, date: (r) => r.created_on ?? dayOfTs(r.created_at), csv: 'assets' })
  const add = <Button onClick={() => openEditor('assets')}><Plus className="size-4" />Tài sản mới</Button>
  const mini = (title: string, xs: Asset[], empty: string, side: (a: Asset) => string) => <Card title={title}>{xs.length ? <ul className="grid gap-2">{xs.slice(0, 5).map((a) => <li key={a.id} className="flex justify-between gap-3 text-sm"><button type="button" className="min-w-0 truncate text-left font-medium hover:text-brand" onClick={() => openEditor('assets', { id: a.id })}>{a.title}</button><span className="shrink-0 text-mute">{side(a)}</span></li>)}</ul> : <p className="text-sm text-mute">{empty}</p>}</Card>
  return (
    <Page title="Compounding Engine" vi="Kho tài sản dùng lại được, để công sức hôm nay còn giá trị ngày mai." action={add}
      help="Mỗi khi hoàn thành một việc, hỏi: phần nào sẽ dùng lại? Lưu phần đó thành tài sản. Bấm Ghi 1 lần dùng mỗi khi bạn hoặc đội ngũ dùng lại. Mục Chưa khai thác gồm tài sản chưa dùng sau 30 ngày, hoặc không dùng lại trong 90 ngày.">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Tổng tài sản" value={rows.length} /><Stat label="Mới trong tháng" value={rows.filter((a) => monthOf(a.created_on) === monthOf(today())).length} /><Stat label="Lượt dùng lại" value={rows.reduce((n, a) => n + a.usage_count, 0)} /><Stat label="Giá trị đo được" value={vnd(rows.reduce((n, a) => n + (a.economic_value ?? 0), 0))} hint="Chỉ tính tài sản có nhập giá trị" /></div>
      {rows.length > 0 && <><div className="grid gap-4 lg:grid-cols-2"><Card title="Tài sản mới theo tháng"><Columns data={assetsByMonth(rows)} name="Tài sản mới" empty="Chưa có tài sản trong 12 tháng qua." /></Card><Card title="Phân bổ theo nhóm"><Bars data={Object.entries(ASSET_TYPE).map(([k, label]) => ({ label, value: rows.filter((a) => a.asset_type === k).length }))} name="Số tài sản" empty="Chưa có tài sản." /></Card></div>
        <div className="grid gap-4 md:grid-cols-3">{mini('Dùng nhiều nhất', [...rows].filter((a) => a.usage_count > 0).sort((a, b) => b.usage_count - a.usage_count), 'Chưa ghi lượt dùng nào.', (a) => `${a.usage_count} lần`)}{mini('Cần nâng cấp', rows.filter(needsUpgrade), 'Không có tài sản nào cần nâng cấp.', (a) => `${a.completeness}%`)}{mini('Chưa khai thác', rows.filter(idle), 'Mọi tài sản đều được dùng gần đây.', (a) => (a.last_used_on ? `dùng ${fmtDate(a.last_used_on)}` : 'chưa dùng'))}</div></>}
      {all.length > 0 && <>{bar}<Select aria-label="Nhóm tài sản" className="w-56" value={type} onChange={setType} options={[{ value: '', label: 'Mọi nhóm tài sản' }, ...opts(ASSET_TYPE)]} /></>}
      {list.length ? <ul className="grid gap-3 md:grid-cols-2">{list.map((a) => <li key={a.id} ref={a.id === focus ? ref : undefined} className={cn('card flex flex-col p-4', a.id === focus && 'border-brand')}>
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-semibold">{a.title}</h3><p className="text-[13px] text-mute">{ASSET_TYPE[a.asset_type]}, tạo {fmtDate(a.created_on)}</p></div><Badge tone={a.status === 'active' ? 'brand' : a.status === 'needs_upgrade' ? 'gold' : 'neutral'}>{ASSET_STATUS[a.status]}</Badge></div>
        {(a.use_value || a.description) && <p className="mt-2 line-clamp-3 text-sm">{a.use_value || a.description}</p>}
        <div className="mt-3 grid gap-1 text-[13px] text-mute"><span>Hoàn thiện {a.completeness}%, tái sử dụng {a.reusability}/10, đã dùng {a.usage_count} lần{a.economic_value != null && `, ${vnd(a.economic_value)}`}</span><Progress value={a.completeness / 100} label={`Mức hoàn thiện ${a.title}`} /></div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><LinkChip table="projects" id={a.project_id} /><Tags tags={a.tags} /></div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3"><span className="flex gap-2"><Button sm variant="outline" onClick={() => recordUse(a)}><MousePointerClick className="size-4" />Ghi 1 lần dùng</Button>{safeUrl(a.url) && <a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand">Mở <ExternalLink className="size-3.5" /></a>}</span><RecordActions table="assets" row={a} /></div>
      </li>)}</ul> : active || type ? <Empty title="Không có tài sản phù hợp" /> : <Empty title="Chưa có tài sản" action={add}>Bắt đầu với thứ bạn đã có: một mẫu báo giá, checklist mở chiến dịch, danh sách khách hàng hoặc quy trình tuyển dụng.</Empty>}
    </Page>
  )
}
