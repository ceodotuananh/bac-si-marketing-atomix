import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpenCheck, BrainCircuit, FlaskConical, Radar, Star } from 'lucide-react'
import { CATEGORIES, markRead, saveProgress, useArticles, useProgress } from '@/data/hooks'
import { db, useTable } from '@/data/store'
import type { KnowledgeArticle, Section } from '@/data/types'
import { ATTRIBUTION_LABEL } from '@/content'
import { cn } from '@/lib/utils'
import { fmtDate } from '@/lib/dates'
import { Badge, Button, Card, Empty, LinkButton, Page, Textarea, toast } from '@/components/ui'
import { LinkChip, openEditor, RecordActions, Tags } from '@/components/records'
import { NoteEditor } from './Knowledge'

const anchor = (i: number) => `s${i}`
function Body({ s }: { s: Section }) {
  const items = Array.isArray(s.body) ? s.body : null
  const cls = 'prose-apex'
  if (!items) return <div className={cn(cls, s.kind === 'example' && 'border-l-2 border-gold pl-4', s.kind === 'warning' && 'border-l-2 border-danger/50 pl-4')}>{(s.body as string).split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
  if (s.kind === 'steps') return <ol className={cn(cls, 'grid list-decimal gap-2 pl-5 marker:font-semibold marker:text-brand')}>{items.map((x) => <li key={x} className="pl-1">{x}</li>)}</ol>
  return <ul className={cn(cls, 'grid list-disc gap-2 pl-5', s.kind === 'warning' ? 'marker:text-danger' : 'marker:text-brand')}>{items.map((x) => <li key={x} className="pl-1">{x}</li>)}</ul>
}

export default function ArticlePage() {
  const { slug = '' } = useParams()
  const all = useArticles(), p = useProgress().get(slug), go = useNavigate()
  const exps = useTable('experiments').filter((e) => e.article_slug === slug), opps = useTable('leverage_opportunities').filter((o) => o.article_slug === slug)
  const [edit, setEdit] = useState(false)
  const i = all.findIndex((a) => a.slug === slug), a = all[i]
  if (!a) return <Empty title="Không tìm thấy bài" action={<LinkButton to="/knowledge">Về thư viện</LinkButton>} />
  const mine = a.category_id === 'personal' && a.id ? (a as KnowledgeArticle) : null
  const same = all.filter((x) => x.category_id === a.category_id && !x.archived), next = same[same.findIndex((x) => x.slug === slug) + 1]
  const exercise = a.sections.find((s) => s.kind === 'exercise')
  const questions = a.sections.find((s) => s.kind === 'questions')
  const think = () => {
    const t = db.insert('thinking_sessions', { title: `Áp dụng ${a.title}`, context: `Bài học: ${a.title}. ${a.summary}`, tags: [a.title] })
    go(`/thinking/${t.id}`)
  }
  return (
    <Page title={a.title} vi={a.subtitle} action={<>
      {mine ? <RecordActions table="knowledge_articles" row={mine} onEdit={() => setEdit(true)} afterTrash={() => go('/knowledge')} /> :
        <Button variant="outline" aria-pressed={!!p?.favorite} onClick={() => saveProgress(slug, { favorite: !p?.favorite })}><Star className={cn('size-4', p?.favorite && 'fill-gold text-gold-ink')} />{p?.favorite ? 'Đã thích' : 'Yêu thích'}</Button>}
      <Button onClick={() => { markRead(slug); toast('Đã đánh dấu đọc. Lần ôn đầu tiên là ngày mai.') }}><BookOpenCheck className="size-4" />{p?.last_read_on && p.status !== 'reading' ? 'Đọc lại xong' : 'Đánh dấu đã đọc'}</Button></>}>
      <Link to={`/knowledge?cat=${a.category_id}`} className="no-print -mt-2 inline-flex items-center gap-1.5 text-sm text-mute hover:text-ink"><ArrowLeft className="size-4" />{CATEGORIES.find((c) => c.id === a.category_id)?.name}</Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <article className="card min-w-0 p-5 sm:p-8">
          <p className="max-w-[62ch] text-lg leading-relaxed">{a.summary}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2"><Badge tone={a.attribution === 'apex' ? 'gold' : 'brand'}>{ATTRIBUTION_LABEL[a.attribution]}</Badge><Tags tags={a.tags} /></div>
          {a.sections.map((s, n) => (
            <section key={s.heading} id={anchor(n)} className="mt-8 scroll-mt-20"><h2 className="mb-3 text-lg font-semibold">{s.heading}</h2><Body s={s} />
              {s === exercise && <div className="no-print mt-4 rounded-xl bg-soft p-4">
                <label htmlFor="ex" className="text-sm font-medium">Bài làm của tôi</label>
                <Textarea id="ex" rows={5} className="mt-1" placeholder="Viết trực tiếp tại đây, hệ thống tự lưu." value={p?.exercise_answer ?? ''} onChange={(e) => saveProgress(slug, { exercise_answer: e.target.value })} />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button sm disabled={!p?.exercise_answer.trim()} onClick={() => { saveProgress(slug, { status: 'applied' }); toast('Đã ghi nhận là đã áp dụng.') }}>Hoàn thành bài tập</Button>
                  <Button sm variant="outline" onClick={() => openEditor('experiments', { preset: { title: `Thử nghiệm: ${a.title}`, hypothesis: p?.exercise_answer ?? '', article_slug: slug } })}><FlaskConical className="size-4" />Tạo thử nghiệm</Button>
                  <Button sm variant="outline" onClick={() => openEditor('leverage_opportunities', { preset: { description: p?.exercise_answer ?? '', article_slug: slug } })}><Radar className="size-4" />Tạo cơ hội</Button>
                  <Button sm variant="outline" onClick={think}><BrainCircuit className="size-4" />Mở Thinking OS</Button>
                </div></div>}
            </section>
          ))}
          {a.source_note && <p className="mt-8 max-w-[70ch] border-t border-line pt-4 text-sm text-mute"><span className="font-medium text-ink">Nguồn.</span> {a.source_note}</p>}
          {next && <Link to={`/knowledge/${next.slug}`} className="no-print mt-6 block rounded-xl border border-line p-4 hover:border-brand"><span className="text-[13px] text-mute">Bài tiếp theo</span><span className="block font-semibold">{next.title}</span></Link>}
        </article>
        <aside className="no-print grid content-start gap-4 lg:sticky lg:top-20 lg:self-start">
          <Card title="Mục lục" className="hidden lg:block"><ol className="grid gap-1 text-sm">{a.sections.map((s, n) => <li key={s.heading}><a href={`#${anchor(n)}`} className="block rounded py-0.5 text-mute hover:text-ink">{s.heading}</a></li>)}</ol></Card>
          <Card title="Ghi chú khi đọc"><Textarea aria-label="Ghi chú khi đọc" rows={4} placeholder={questions ? (questions.body as string[])[0] : 'Điều đáng nhớ…'} value={p?.notes ?? ''} onChange={(e) => saveProgress(slug, { notes: e.target.value })} />{p?.next_review_on && <p className="mt-2 text-[13px] text-mute">Ôn lại ngày {fmtDate(p.next_review_on)}</p>}</Card>
          {(exps.length > 0 || opps.length > 0) && <Card title="Sinh ra từ bài này"><div className="flex flex-wrap gap-2">{exps.map((e) => <LinkChip key={e.id} table="experiments" id={e.id} />)}{opps.map((e) => <LinkChip key={e.id} table="leverage_opportunities" id={e.id} />)}</div></Card>}
        </aside>
      </div>
      {edit && mine && <NoteEditor row={mine} close={() => setEdit(false)} />}
    </Page>
  )
}
