import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BookOpenCheck, Plus, Star } from 'lucide-react'
import { useArticles, CATEGORIES, useProgress, useProgram } from '@/data/hooks'
import { ATTRIBUTION_LABEL, wordCount } from '@/content'
import { cn, matches } from '@/lib/utils'
import { Badge, Button, Card, Dialog, Empty, Field, Input, Page, Progress, Select, TagsInput, Textarea, toast } from '@/components/ui'
import { db } from '@/data/store'
import type { KnowledgeArticle, Section } from '@/data/types'

export default function Knowledge() {
  const all = useArticles(), prog = useProgress(), day = useProgram()
  const [sp, setSp] = useSearchParams()
  const cat = sp.get('cat') ?? ''
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [note, setNote] = useState(false)
  const status = (s: string) => prog.get(s)?.status
  const list = all.filter((a) => !a.archived && (!cat || a.category_id === cat) && matches(q, a.title, a.subtitle, a.summary, a.tags, a.sections.flatMap((s) => s.body))
    && (!st || (st === 'fav' ? prog.get(a.slug)?.favorite || a.favorite : st === 'unread' ? !['read', 'applied'].includes(status(a.slug) ?? '') : status(a.slug) === st)))
  const core = all.filter((a) => a.category_id !== 'personal')
  const read = core.filter((a) => ['read', 'applied'].includes(status(a.slug) ?? '')).length
  const next = day && all.find((a) => a.slug === day.articleSlug)
  const groups = [...new Set(list.map((a) => a.category_id + '|' + a.group_name))]
  return (
    <Page title="Knowledge Center" vi={`${core.length} bài lý thuyết có ví dụ, câu hỏi phản biện và bài tập.`}
      help="Chọn một nhóm, đọc một bài, làm bài tập ngay trong trang. Khi đánh dấu đã đọc, hệ thống sẽ nhắc ôn lại sau 1, 7, 21, 60 và 120 ngày. Từ mỗi bài bạn có thể tạo thử nghiệm hoặc cơ hội đòn bẩy."
      action={<Button onClick={() => setNote(true)}><Plus className="size-4" />Viết ghi chú</Button>}>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card title="Tiến độ đọc"><p className="mb-2 text-2xl font-semibold">{read}<span className="text-base font-normal text-mute"> / {core.length} bài</span></p><Progress value={read / core.length} label="Tiến độ đọc" /></Card>
        {next && <Link to={`/knowledge/${next.slug}`} className="card flex items-center gap-4 p-5 hover:border-brand"><BookOpenCheck className="size-6 shrink-0 text-brand" /><span className="min-w-0"><span className="text-[13px] text-mute">Bài của hôm nay, ngày {day.day}/365</span><span className="block text-lg font-semibold">{next.title}</span><span className="block text-sm text-mute">{next.summary}</span></span></Link>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Input type="search" aria-label="Tìm bài" placeholder="Tìm trong toàn bộ nội dung" className="min-w-0 flex-1 basis-56" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Trạng thái đọc" className="w-44" value={st} onChange={setSt} options={[{ value: '', label: 'Mọi trạng thái' }, { value: 'unread', label: 'Chưa đọc' }, { value: 'read', label: 'Đã đọc' }, { value: 'applied', label: 'Đã áp dụng' }, { value: 'fav', label: 'Yêu thích' }]} />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Nhóm">
        {[{ id: '', name: 'Tất cả' }, ...CATEGORIES].map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => setSp(c.id ? { cat: c.id } : {}, { replace: true })} className={cn('rounded-lg border px-3 py-1.5 text-sm', cat === c.id ? 'border-brand bg-brand-soft font-medium text-brand' : 'border-line-strong bg-card')}>{c.name}</button>)}
      </div>
      {groups.map((g) => {
        const [cid, name] = g.split('|')
        const items = list.filter((a) => a.category_id === cid && a.group_name === name)
        return (
          <section key={g}>
            <h2 className="mb-2 text-lg font-semibold">{name} <span className="text-sm font-normal text-mute">{items.length} bài</span></h2>
            <ul className="card divide-y divide-line overflow-hidden">{items.map((a) => {
              const p = prog.get(a.slug)
              return <li key={a.slug}><Link to={`/knowledge/${a.slug}`} className="grid gap-x-6 gap-y-1 px-4 py-3 hover:bg-soft sm:px-5 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_auto] md:items-center">
                <span><span className="flex items-center gap-1.5 font-semibold">{a.title}{(p?.favorite || a.favorite) && <Star className="size-3.5 fill-gold text-gold-ink" aria-label="Yêu thích" />}</span><span className="block text-[13px] text-mute">{a.subtitle}</span></span>
                <span className="text-sm text-mute">{a.summary}</span>
                <span className="flex items-center gap-2 text-[13px] text-mute">{Math.max(1, Math.round(wordCount(a) / 200))} phút{p?.status === 'read' && <Badge tone="brand">Đã đọc</Badge>}{p?.status === 'applied' && <Badge tone="gold">Đã áp dụng</Badge>}</span>
              </Link></li>
            })}</ul>
          </section>
        )
      })}
      {!list.length && (cat === 'personal' && !q && !st ? <Empty title="Chưa có ghi chú cá nhân" action={<Button onClick={() => setNote(true)}>Viết ghi chú đầu tiên</Button>}>Viết lại một ý bằng lời của bạn, kèm điều kiện áp dụng và một phản ví dụ.</Empty> : <Empty title="Không có bài phù hợp">Thử từ khoá khác hoặc bỏ bớt bộ lọc.</Empty>)}
      {note && <NoteEditor close={() => setNote(false)} />}
    </Page>
  )
}
export const ATTR = ATTRIBUTION_LABEL

export function NoteEditor({ row, close }: { row?: KnowledgeArticle; close: () => void }) {
  const go = useNavigate()
  const body = (h: string) => { const b = row?.sections.find((s) => s.heading === h)?.body; return typeof b === 'string' ? b : '' }
  const [f, setF] = useState({ title: row?.title ?? '', summary: row?.summary ?? '', idea: body('Ý chính'), when: body('Khi nào áp dụng'), counter: body('Phản ví dụ'), link: body('Liên hệ với ý khác'), source: row?.source_note ?? '', tags: row?.tags ?? [] as string[] })
  const save = () => {
    if (!f.title.trim()) return toast('Hãy đặt tên cho ghi chú.', { tone: 'error' })
    const sections: Section[] = ([['Ý chính', f.idea], ['Khi nào áp dụng', f.when], ['Phản ví dụ', f.counter], ['Liên hệ với ý khác', f.link]] as const).filter(([, b]) => b.trim()).map(([heading, b]) => ({ heading, kind: 'text', body: b }))
    const patch = { title: f.title.trim(), summary: f.summary, source_note: f.source, tags: f.tags, sections }
    if (row) db.update('knowledge_articles', row.id, patch)
    else { const slug = `note-${crypto.randomUUID().slice(0, 8)}`; db.insert('knowledge_articles', { ...patch, slug }); go(`/knowledge/${slug}`) }
    toast('Đã lưu ghi chú.'); close()
  }
  const area = (k: 'idea' | 'when' | 'counter' | 'link', label: string, hint?: string) => <Field label={label} hint={hint}>{(id) => <Textarea id={id} rows={2} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}</Field>
  return (
    <Dialog open wide onClose={close} title={row ? 'Sửa ghi chú' : 'Ghi chú mới'} footer={<><Button variant="outline" onClick={close}>Huỷ</Button><Button onClick={save}>Lưu ghi chú</Button></>}>
      <div className="grid gap-4">
        <Field label="Tên ghi chú *">{(id) => <Input id={id} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field>
        <Field label="Tóm tắt một câu">{(id) => <Input id={id} value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} />}</Field>
        {area('idea', 'Ý chính')}{area('when', 'Khi nào áp dụng')}{area('counter', 'Phản ví dụ', 'Trường hợp nào ý này sai?')}{area('link', 'Liên hệ với ý khác')}
        <Field label="Nguồn">{(id) => <Input id={id} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} />}</Field>
        <Field label="Thẻ">{(id) => <TagsInput id={id} value={f.tags} onChange={(tags) => setF({ ...f, tags })} />}</Field>
      </div>
    </Dialog>
  )
}
