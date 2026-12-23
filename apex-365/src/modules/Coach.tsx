import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClipboardCopy, KeyRound, Plus, Send, Square, Trash2 } from 'lucide-react'
import { buildSystem, MODES, wrap } from '../../server/prompts'
import { db, useSettings, useTable } from '@/data/store'
import { supabase } from '@/data/supabase'
import { buildContext, SOURCE_LABEL, SOURCE_SCOPE } from '@/data/aiContext'
import { AI_SOURCES, type AiMessage, type AiSource, type CoachMode } from '@/data/types'
import { cn } from '@/lib/utils'
import { fmtDate } from '@/lib/dates'
import { Button, Dialog, Field, IconButton, Input, Notice, Page, Textarea, toast } from '@/components/ui'
import { trashWithUndo } from '@/components/records'

type Status = { configured: boolean; auth: 'supabase' | 'code' | 'open' | 'blocked' } | null
const CODE = 'apex-coach-code'
const headers = async () => {
  const h: Record<string, string> = { 'content-type': 'application/json' }
  const code = localStorage.getItem(CODE); if (code) h['x-apex-code'] = code
  const token = (await supabase?.auth.getSession())?.data.session?.access_token; if (token) h.authorization = `Bearer ${token}`
  return h
}
/** Hiển thị Markdown tối giản bằng phần tử React, không chèn HTML thô từ model. */
function Rich({ text }: { text: string }) {
  const inline = (s: string): ReactNode[] => s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) => (p.startsWith('**') && p.length > 4 ? <b key={i}>{p.slice(2, -2)}</b> : p.startsWith('`') && p.length > 2 ? <code key={i} className="rounded bg-soft px-1">{p.slice(1, -1)}</code> : p))
  return <div className="grid gap-2 leading-relaxed">{text.split('\n').map((l, i) => {
    const h = l.match(/^#{1,4}\s+(.*)/), b = l.match(/^(\s*)[-*]\s+(.*)/), n = l.match(/^(\s*)(\d+)[.)]\s+(.*)/)
    if (h) return <h3 key={i} className="mt-2 font-semibold">{inline(h[1])}</h3>
    if (b) return <p key={i} className="flex gap-2" style={{ paddingLeft: b[1].length * 6 }}><span className="text-brand">•</span><span>{inline(b[2])}</span></p>
    if (n) return <p key={i} className="flex gap-2" style={{ paddingLeft: n[1].length * 6 }}><span className="font-medium text-brand">{n[2]}.</span><span>{inline(n[3])}</span></p>
    return l.trim() && !/^-{3,}$/.test(l) ? <p key={i}>{inline(l)}</p> : null
  })}</div>
}
export default function Coach() {
  const [sp, setSp] = useSearchParams()
  const settings = useSettings(), perm = settings?.ai_permissions
  const convs = [...useTable('ai_conversations')].sort((a, b) => b.updated_at.localeCompare(a.updated_at)), all = useTable('ai_messages')
  const cid = sp.get('c'), conv = convs.find((c) => c.id === cid)
  const msgs = all.filter((m) => m.conversation_id === conv?.id).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const [status, setStatus] = useState<Status>(null), [checked, setChecked] = useState(false)
  const [newMode, setNewMode] = useState<CoachMode>('thinking')
  const mode = conv?.mode ?? newMode
  const [text, setText] = useState(''), [src, setSrc] = useState<AiSource[]>([]), [preview, setPreview] = useState<string | null>(null)
  const [live, setLive] = useState<{ cid: string; text: string } | null>(null), [err, setErr] = useState(''), [askCode, setAskCode] = useState(false)
  const abort = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null)
  useEffect(() => { fetch('/api/ai-coach').then((r) => (r.headers.get('content-type')?.includes('json') ? r.json() : null)).then(setStatus).catch(() => setStatus(null)).finally(() => setChecked(true)); return () => abort.current?.abort() }, [])
  useEffect(() => { if (msgs.length || live) end.current?.scrollIntoView({ block: 'nearest' }) }, [msgs.length, live?.text.length, live])
  const ready = !!status?.configured && status.auth !== 'blocked'
  const allowed = AI_SOURCES.filter((s) => perm?.[s])
  const picked = src.filter((s) => perm?.[s])
  const history = (list: AiMessage[]) => list.map((m) => ({ role: m.role, content: m.role === 'user' ? wrap(m.content, m.context_text) : m.content }))

  async function run(id: string, m: CoachMode) {
    const list = db.rows('ai_messages').filter((x) => x.conversation_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at))
    const ctl = new AbortController(); abort.current = ctl
    let out = ''
    setErr(''); setLive({ cid: id, text: '' })
    try {
      const r = await fetch('/api/ai-coach', { method: 'POST', headers: await headers(), body: JSON.stringify({ mode: m, messages: history(list) }), signal: ctl.signal })
      if (!r.ok || !r.body) { const e = (await r.json().catch(() => ({}))) as { error?: string; need?: string }; if (e.need === 'code') setAskCode(true); throw new Error(e.error ?? `Máy chủ trả lỗi ${r.status}.`) }
      const rd = r.body.pipeThrough(new TextDecoderStream()).getReader()
      let buf = '', stop: string | null = null
      for (;;) {
        const { done, value } = await rd.read()
        if (done) break
        buf += value
        const lines = buf.split('\n'); buf = lines.pop()!
        for (const l of lines) if (l) {
          const e = JSON.parse(l) as { t: string; v?: string; stop?: string }
          if (e.t === 'text') { out += e.v; setLive({ cid: id, text: out }) } else if (e.t === 'error') throw new Error(e.v); else if (e.t === 'done') stop = e.stop ?? ''
        }
      }
      if (stop === null) throw new Error('Kết nối bị ngắt trước khi trả lời xong.')
      if (stop === 'refusal') throw new Error('AI từ chối trả lời yêu cầu này. Hãy diễn đạt lại câu hỏi.')
      if (stop === 'max_tokens') setErr('Câu trả lời bị cắt vì quá dài. Bạn có thể nhắn "viết tiếp".')
    } catch (e) { if (!ctl.signal.aborted) setErr(e instanceof Error ? e.message : String(e)) }
    if (out.trim()) { db.insert('ai_messages', { conversation_id: id, role: 'assistant', content: out }); db.update('ai_conversations', id, {}) }
    setLive(null); abort.current = null
  }
  const send = (context: string) => {
    const q = text.trim(); if (!q || live) return
    const id = conv?.id ?? db.insert('ai_conversations', { title: q.slice(0, 70), mode }).id
    db.insert('ai_messages', { conversation_id: id, role: 'user', content: q, context_text: context, context_sources: context ? picked : [] })
    setText(''); setSrc([]); setPreview(null); setSp({ c: id }, { replace: true })
    void run(id, mode)
  }
  const copy = async (context: string) => {
    const body = [buildSystem(mode), ...history(msgs).map((m) => `[${m.role === 'user' ? 'Tôi' : 'Trợ lý'}]\n${m.content}`), wrap(text.trim(), context)].join('\n\n---\n\n')
    try { await navigator.clipboard.writeText(body); toast('Đã sao chép prompt. Bạn có thể dán vào công cụ AI đang dùng.'); setPreview(null) } catch { toast('Trình duyệt chặn sao chép. Hãy chọn và sao chép trong khung xem trước.', { tone: 'error' }) }
  }
  const last = msgs.at(-1)
  return (
    <Page title="APEX Intelligence" vi="Người phản biện cho suy nghĩ của bạn." action={conv && <Button variant="outline" disabled={!!live} onClick={() => { setSp({}); setErr('') }}><Plus className="size-4" />Hội thoại mới</Button>}
      help="Chọn chế độ, đặt câu hỏi và nếu cần thì đính kèm dữ liệu. AI chỉ nhận những nguồn bạn cho phép trong Cài đặt và chọn cho từng tin nhắn. Bạn luôn thấy và sửa được phần dữ liệu trước khi gửi. Hồ sơ cá nhân không được gửi.">
      {checked && !ready && <Notice>{status?.auth === 'blocked' && status.configured ? 'AI Coach đang khoá: máy chủ cần đặt AI_COACH_ACCESS_CODE khi chạy ở chế độ Local.' : 'Chưa có ANTHROPIC_API_KEY trên máy chủ nên chưa trò chuyện trực tiếp được.'} Bạn vẫn soạn câu hỏi, đính kèm dữ liệu và sao chép prompt hoàn chỉnh để dùng ở công cụ AI khác. Các module còn lại không phụ thuộc AI.</Notice>}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_270px]">
        <div className="grid min-w-0 content-start gap-4">
          {!conv && <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 font-semibold">Chọn chế độ</legend>{(Object.keys(MODES) as CoachMode[]).map((k) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => { setNewMode(k); if (!text.trim() || Object.values(MODES).some((z) => z.starter === text)) setText(MODES[k].starter) }} className={cn('card p-3.5 text-left', mode === k && 'border-brand bg-brand-soft')}><span className="font-semibold">{MODES[k].name}</span><span className="block text-sm text-mute">{MODES[k].vi}</span></button>)}</fieldset>}
          {conv && <section aria-label="Hội thoại" className="grid gap-4">
            <p className="text-sm text-mute">{MODES[mode].name}: {MODES[mode].vi}</p>
            {msgs.map((m) => m.role === 'user' ? <div key={m.id} className="ml-auto max-w-[85%] rounded-xl bg-soft px-4 py-3"><p className="whitespace-pre-line">{m.content}</p>{m.context_text && <details className="mt-2 text-sm text-mute"><summary className="cursor-pointer">Đã gửi kèm: {m.context_sources.map((s) => SOURCE_LABEL[s as AiSource]).join(', ')}</summary><pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap font-[inherit]">{m.context_text}</pre></details>}</div>
              : <div key={m.id} className="card p-4 sm:p-5"><Rich text={m.content} /><div className="mt-3 flex justify-end"><IconButton label="Sao chép câu trả lời" onClick={() => void navigator.clipboard.writeText(m.content).then(() => toast('Đã sao chép.'))}><ClipboardCopy className="size-4" /></IconButton></div></div>)}
            {live?.cid === conv.id && <div className="card p-4 sm:p-5" aria-live="polite">{live.text ? <Rich text={live.text} /> : <p className="animate-pulse text-mute">Đang suy nghĩ…</p>}</div>}
            <div ref={end} />
          </section>}
          {err && <Notice tone="error" action={conv && last?.role === 'user' && !live && <Button sm variant="outline" onClick={() => void run(conv.id, conv.mode)}>Thử lại</Button>}>{err}</Notice>}
          <div className="card grid gap-3 p-4">
            <Textarea aria-label="Câu hỏi" rows={3} placeholder={MODES[mode].starter} value={text} onChange={(e) => setText(e.target.value)} />
            <div><p className="mb-1.5 text-sm text-mute">Đính kèm dữ liệu cho tin nhắn này</p>{allowed.length ? <div className="flex flex-wrap gap-2">{allowed.map((s) => <button key={s} type="button" title={SOURCE_SCOPE[s]} aria-pressed={src.includes(s)} onClick={() => setSrc(src.includes(s) ? src.filter((x) => x !== s) : [...src, s])} className={cn('rounded-lg border px-3 py-1.5 text-sm', src.includes(s) ? 'border-brand bg-brand-soft text-brand' : 'border-line-strong')}>{SOURCE_LABEL[s]}</button>)}</div> : <p className="text-sm">Bạn chưa cho phép nguồn nào. <Link to="/settings#ai" className="font-medium text-brand">Mở quyền dữ liệu</Link></p>}</div>
            <div className="flex flex-wrap justify-end gap-2">
              {status?.auth === 'code' && <Button variant="ghost" onClick={() => setAskCode(true)}><KeyRound className="size-4" />Mã truy cập</Button>}
              {live ? <Button variant="outline" onClick={() => abort.current?.abort()}><Square className="size-4" />Dừng</Button> : <>
                <Button variant={ready ? 'ghost' : 'primary'} disabled={!text.trim()} onClick={() => (picked.length ? setPreview(buildContext(picked)) : void copy(''))}><ClipboardCopy className="size-4" />Sao chép prompt</Button>
                {ready && <Button disabled={!text.trim()} onClick={() => (picked.length ? setPreview(buildContext(picked)) : send(''))}><Send className="size-4" />{picked.length ? 'Xem trước rồi gửi' : 'Gửi'}</Button>}</>}
            </div>
          </div>
        </div>
        <aside><h2 className="mb-2 font-semibold">Hội thoại đã lưu</h2>{convs.length ? <ul className="grid gap-1">{convs.map((c) => <li key={c.id} className={cn('flex items-center rounded-lg', c.id === cid && 'bg-brand-soft')}><button type="button" disabled={!!live} onClick={() => { setSp({ c: c.id }); setErr('') }} className="min-w-0 flex-1 px-3 py-2 text-left"><span className="block truncate text-sm font-medium">{c.title}</span><span className="text-[13px] text-mute">{MODES[c.mode].name}, {fmtDate(c.updated_at)}</span></button><IconButton label={`Xoá ${c.title}`} onClick={() => trashWithUndo('ai_conversations', c.id, () => c.id === cid && setSp({}))}><Trash2 className="size-4" /></IconButton></li>)}</ul> : <p className="text-sm text-mute">Chưa có hội thoại.</p>}</aside>
      </div>
      <Dialog open={preview !== null} wide onClose={() => setPreview(null)} title="Dữ liệu sắp gửi cho AI" footer={<><Button variant="outline" onClick={() => setPreview(null)}>Huỷ</Button><Button variant={ready ? 'outline' : 'primary'} onClick={() => void copy(preview ?? '')}>Sao chép prompt</Button>{ready && <Button onClick={() => send((preview ?? '').trim())}>Gửi dữ liệu này</Button>}</>}>
        <p className="mb-3 text-sm text-mute">Đây là toàn bộ dữ liệu được đính kèm, đúng từng chữ. Bạn có thể xoá hoặc sửa phần không muốn chia sẻ.{msgs.length > 0 && ` Nội dung ${msgs.length} tin nhắn trước trong hội thoại này cũng được gửi lại để AI hiểu mạch.`}</p>
        <Field label="Dữ liệu đính kèm">{(id) => <Textarea id={id} rows={12} className="text-sm" value={preview ?? ''} placeholder="Các nguồn đã chọn chưa có dữ liệu." onChange={(e) => setPreview(e.target.value)} />}</Field>
        <p className="mt-2 text-[13px] text-mute">{(preview ?? '').length.toLocaleString('vi-VN')} ký tự. Câu hỏi: {text.trim()}</p>
      </Dialog>
      <CodeDialog open={askCode} close={() => setAskCode(false)} />
    </Page>
  )
}
function CodeDialog({ open, close }: { open: boolean; close: () => void }) {
  const [v, setV] = useState(() => localStorage.getItem(CODE) ?? '')
  return <Dialog open={open} onClose={close} title="Mã truy cập AI Coach" footer={<Button onClick={() => { if (v) localStorage.setItem(CODE, v); else localStorage.removeItem(CODE); toast('Đã lưu mã trên trình duyệt này.'); close() }}>Lưu mã</Button>}><p className="mb-3 text-sm text-mute">Nhập giá trị AI_COACH_ACCESS_CODE đã đặt trên máy chủ. Đây không phải API key của Anthropic.</p><Field label="Mã truy cập">{(id) => <Input id={id} type="password" autoComplete="off" value={v} onChange={(e) => setV(e.target.value)} />}</Field></Dialog>
}
