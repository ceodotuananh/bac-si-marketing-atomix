import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, Circle, FlaskConical, Plus, Radar, Scale, X } from 'lucide-react'
import { db, useTable } from '@/data/store'
import type { ThinkingSession as T } from '@/data/types'
import { LENSES, lensDone, type Lens } from '@/lib/metrics'
import { cn, nf } from '@/lib/utils'
import { biases } from '@/content/biases'
import { Button, Card, Check, Empty, Field, IconButton, Input, LinkButton, Notice, NumberInput, Page, Range, Select, Textarea, toast } from '@/components/ui'
import { LinkChip, Links, openEditor, RecordActions } from '@/components/records'

const META: Record<Lens, { name: string; vi: string; lead: string; article?: string }> = {
  first: { name: 'First Principles', vi: 'Nguyên lý gốc', lead: 'Phân rã vấn đề thành từng phát biểu. Đánh dấu cái nào là sự thật, cái nào chỉ là giả định hoặc thói quen.', article: 'first-principles-thinking' },
  second: { name: 'Second-order', vi: 'Hệ quả cấp hai', lead: 'Sau hành động này, ai phản ứng? Rồi sao nữa?', article: 'second-order-thinking' },
  inversion: { name: 'Inversion', vi: 'Đảo ngược', lead: 'Giả sử mục tiêu đã thất bại hoàn toàn. Liệt kê nguyên nhân và cách chặn từng nguyên nhân.', article: 'inversion-thinking' },
  systems: { name: 'Systems', vi: 'Hệ thống', lead: 'Cấu trúc nào đang tạo ra vấn đề này lặp đi lặp lại?', article: 'systems-thinking' },
  probabilistic: { name: 'Probabilistic', vi: 'Xác suất', lead: 'Lập các kịch bản, gán xác suất và giá trị. Kiểm tra bạn có chịu được kịch bản xấu nhất không.', article: 'probabilistic-thinking' },
  opportunity: { name: 'Opportunity Cost', vi: 'Chi phí cơ hội', lead: 'Cùng nguồn lực này, phương án tốt nhất bị bỏ lại là gì?', article: 'opportunity-cost-thinking' },
  pareto: { name: 'Pareto', vi: '80/20', lead: 'Ước lượng mức đóng góp của từng yếu tố vào kết quả. Yếu tố nào gánh phần lớn?', article: 'pareto-thinking' },
  meta: { name: 'Meta-cognition', vi: 'Kiểm tra thiên kiến', lead: 'Đọc lại lập luận phía trên như thể của một người khác. Thiên kiến nào có mặt?', article: 'meta-cognition' },
  longterm: { name: 'Long-term', vi: 'Dài hạn', lead: 'Nếu tiếp tục theo hướng này, 3, 5 và 10 năm nữa sẽ ra sao?', article: 'long-term-thinking-method' },
  synthesis: { name: 'Synthesis', vi: 'Tổng hợp', lead: 'Gom các ý mạnh nhất thành một kết luận và một hành động có ngày cụ thể.' },
}
type Row = Record<string, string | number | null>
type A = Record<string, unknown>
const INPUTS = [['problem', 'Vấn đề', 'Viết thành một câu hỏi.'], ['context', 'Bối cảnh', 'Chuyện gì đang diễn ra, ai liên quan?'], ['goal', 'Mục tiêu', 'Kết quả đo được, có thời hạn.'], ['assumptions', 'Giả định', 'Những điều bạn đang tin mà chưa kiểm chứng.'], ['constraints', 'Ràng buộc', 'Tiền, thời gian, pháp lý, con người.'], ['data_available', 'Dữ liệu hiện có', 'Con số và nguồn.']] as const

export default function ThinkingSession() {
  const { id } = useParams(), go = useNavigate()
  const t = useTable('thinking_sessions').find((x) => x.id === id)
  const decisions = useTable('decisions').filter((d) => d.thinking_session_id === id), opps = useTable('leverage_opportunities').filter((d) => d.thinking_session_id === id)
  const [lens, setLens] = useState<Lens | 'input'>('input')
  if (!t) return <Empty title="Không tìm thấy phiên phân tích" action={<LinkButton to="/thinking">Về Thinking OS</LinkButton>} />
  const set = (p: Partial<T>) => db.update('thinking_sessions', t.id, p)
  const a = (lens === 'input' ? {} : (t.analysis[lens] as A)) ?? {}
  const put = (p: A) => set({ analysis: { ...db.get('thinking_sessions', t.id)!.analysis, [lens]: { ...a, ...p } } })
  const steps: (Lens | 'input')[] = ['input', ...LENSES], at = steps.indexOf(lens)
  return (
    <Page title={t.title || 'Phiên phân tích mới'} vi="Thinking OS, nội dung tự lưu khi bạn gõ." action={<RecordActions table="thinking_sessions" row={t} onEdit={() => setLens('input')} afterTrash={() => go('/thinking')} />}>
      <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        <nav aria-label="Lăng kính" className="no-print -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:grid lg:content-start lg:overflow-visible lg:px-0">
          {steps.map((s) => {
            const ok = s === 'input' ? !!t.problem.trim() && !!t.goal.trim() : lensDone(t, s)
            return <button key={s} type="button" aria-current={lens === s ? 'step' : undefined} onClick={() => setLens(s)} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left text-sm', lens === s ? 'bg-brand-soft font-semibold text-brand' : 'hover:bg-soft')}>
              {ok ? <CheckCircle2 className="size-4 shrink-0 text-brand" aria-label="Đã có nội dung" /> : <Circle className="size-4 shrink-0 text-mute/60" aria-hidden />}<span>{s === 'input' ? 'Vấn đề' : META[s].name}</span></button>
          })}
        </nav>
        <div className="grid min-w-0 content-start gap-4">
          <Card title={lens === 'input' ? 'Mô tả vấn đề' : `${META[lens].name}: ${META[lens].vi}`} action={lens !== 'input' && META[lens].article && <LinkButton variant="ghost" sm to={`/knowledge/${META[lens].article}`}>Xem lý thuyết</LinkButton>}>
            {lens === 'input' ? (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Tên phiên" className="md:col-span-2">{(i) => <Input id={i} value={t.title} placeholder="Ví dụ: Vì sao khách mới không quay lại?" onChange={(e) => set({ title: e.target.value })} />}</Field>
                {INPUTS.map(([k, label, hint]) => <Field key={k} label={label} hint={hint}>{(i) => <Textarea id={i} rows={3} value={t[k]} onChange={(e) => set({ [k]: e.target.value })} />}</Field>)}
              </div>
            ) : <><p className="mb-4 max-w-[68ch] text-mute">{META[lens].lead}</p><LensForm key={lens} lens={lens} a={a} put={put} t={t} /></>}
          </Card>
          {lens === 'synthesis' && <SynthesisActions t={t} a={a} set={set} />}
          {lens === 'synthesis' && <Links title="Đã tạo từ phiên này" empty="Chưa có bản ghi nào được tạo.">{[...decisions.map((d) => <LinkChip key={d.id} table="decisions" id={d.id} />), ...opps.map((d) => <LinkChip key={d.id} table="leverage_opportunities" id={d.id} />)]}</Links>}
          <div className="no-print flex justify-between"><Button variant="outline" disabled={at === 0} onClick={() => setLens(steps[at - 1])}>Quay lại</Button><Button disabled={at === steps.length - 1} onClick={() => setLens(steps[at + 1])}>Tiếp theo</Button></div>
        </div>
      </div>
    </Page>
  )
}

function Rows({ rows, onChange, add, blank, children }: { rows: Row[]; onChange: (r: Row[]) => void; add: string; blank: Row; children: (r: Row, set: (p: Row) => void, i: number) => ReactNode }) {
  return (
    <div className="grid gap-2">
      {rows.map((r, i) => <div key={i} className="flex items-start gap-2 rounded-xl border border-line p-3"><div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-12">{children(r, (p) => onChange(rows.map((x, j) => (j === i ? { ...x, ...p } : x))), i)}</div><IconButton label="Bỏ dòng" onClick={() => onChange(rows.filter((_, j) => j !== i))}><X className="size-4" /></IconButton></div>)}
      <Button variant="outline" sm className="justify-self-start" onClick={() => onChange([...rows, { ...blank }])}><Plus className="size-4" />{add}</Button>
    </div>
  )
}

function LensForm({ lens, a, put, t }: { lens: Lens; a: A; put: (p: A) => void; t: T }) {
  const s = (k: string) => (a[k] as string) ?? '', rows = (k: string) => (a[k] as Row[]) ?? []
  const area = (k: string, label: string, hint?: string) => <Field label={label} hint={hint}>{(i) => <Textarea id={i} rows={3} value={s(k)} onChange={(e) => put({ [k]: e.target.value })} />}</Field>
  const grid = 'grid gap-4 md:grid-cols-2'
  switch (lens) {
    case 'first': {
      const f = rows('facts'), n = (k: string) => f.filter((x) => x.kind === k && x.text).length
      return <div className="grid gap-4">
        <Rows rows={f} onChange={(facts) => put({ facts })} add="Thêm phát biểu" blank={{ text: '', kind: 'assumption' }}>{(r, set) => <>
          <div className="sm:col-span-8"><Input aria-label="Phát biểu" placeholder="Ví dụ: Khách rời đi vì giá" value={r.text as string} onChange={(e) => set({ text: e.target.value })} /></div>
          <div className="sm:col-span-4"><Select aria-label="Phân loại" value={r.kind as string} onChange={(kind) => set({ kind })} options={[{ value: 'fact', label: 'Sự thật có bằng chứng' }, { value: 'assumption', label: 'Giả định' }, { value: 'habit', label: 'Thói quen ngành' }]} /></div></>}</Rows>
        {f.length > 0 && <Notice>{n('fact')} sự thật, {n('assumption')} giả định, {n('habit')} thói quen. {n('fact') < n('assumption') + n('habit') ? 'Phần lớn lập luận đang đứng trên điều chưa kiểm chứng. Chọn một giả định để thử trước.' : 'Nền tảng khá chắc. Hãy thử thiết kế lại chỉ từ các sự thật.'}</Notice>}
        {area('rebuild', 'Nếu chỉ dựa vào các sự thật, tôi sẽ thiết kế giải pháp nào?')}
      </div>
    }
    case 'second': return <div className="grid gap-4">{area('l1', 'Hệ quả cấp 1: điều xảy ra ngay')}{area('l2', 'Hệ quả cấp 2: khách hàng, đội ngũ, đối thủ phản ứng thế nào?')}{area('l3', 'Hệ quả cấp 3: sau 1–3 năm, trạng thái bình thường mới là gì?')}{area('guard', 'Điều chỉnh nào giữ được cấp 1 mà giảm tác hại ở cấp 2, 3?')}</div>
    case 'inversion': {
      const f = [...rows('failures')]
      const top = f.map((r) => ({ r, s: Number(r.p ?? 5) * Number(r.d ?? 5) })).filter((x) => x.r.text).sort((x, y) => y.s - x.s)[0]
      return <div className="grid gap-4">
        <Rows rows={f} onChange={(failures) => put({ failures })} add="Thêm nguyên nhân thất bại" blank={{ text: '', prevent: '', p: 5, d: 5 }}>{(r, set) => <>
          <div className="sm:col-span-6"><Input aria-label="Nguyên nhân" placeholder="Nguyên nhân" value={r.text as string} onChange={(e) => set({ text: e.target.value })} /></div>
          <div className="sm:col-span-6"><Input aria-label="Cách chặn" placeholder="Cách chặn hoặc dấu hiệu sớm" value={r.prevent as string} onChange={(e) => set({ prevent: e.target.value })} /></div>
          <div className="text-[13px] text-mute sm:col-span-6">Khả năng xảy ra<Range aria-label="Khả năng xảy ra" value={r.p as number} onChange={(p) => set({ p })} /></div>
          <div className="text-[13px] text-mute sm:col-span-6">Mức thiệt hại<Range aria-label="Mức thiệt hại" value={r.d as number} onChange={(d) => set({ d })} /></div></>}</Rows>
        {top && <Notice>Rủi ro lớn nhất: <b>{top.r.text}</b> ({top.s}/100).{!top.r.prevent && ' Mục này chưa có cách chặn.'}</Notice>}
        {area('doing', 'Tôi đang tự tay làm điều nào trong danh sách này?')}
      </div>
    }
    case 'systems': return <div className={grid}>{area('inputs', 'Đầu vào')}{area('outputs', 'Đầu ra')}{area('actors', 'Tác nhân và động cơ của họ')}{area('loops', 'Vòng lặp phản hồi', 'Ví dụ: chậm phản hồi → khách rời → thiếu người → chậm hơn')}{area('bottleneck', 'Điểm nghẽn', 'Nơi việc chất đống ngay phía trước')}{area('intervene', 'Một điểm can thiệp duy nhất và độ trễ dự kiến')}</div>
    case 'probabilistic': {
      const f = rows('scenarios'), sum = f.reduce((n, r) => n + Number(r.p ?? 0), 0), ev = f.reduce((n, r) => n + (Number(r.p ?? 0) / 100) * Number(r.v ?? 0), 0)
      return <div className="grid gap-4">
        <Rows rows={f} onChange={(scenarios) => put({ scenarios })} add="Thêm kịch bản" blank={{ name: '', p: null, v: null }}>{(r, set) => <>
          <div className="sm:col-span-6"><Input aria-label="Kịch bản" placeholder="Kịch bản" value={r.name as string} onChange={(e) => set({ name: e.target.value })} /></div>
          <div className="sm:col-span-2"><NumberInput aria-label="Xác suất phần trăm" placeholder="%" min={0} max={100} value={r.p as number | null} onChange={(p) => set({ p })} /></div>
          <div className="sm:col-span-4"><NumberInput aria-label="Giá trị" placeholder="Giá trị (₫, có thể âm)" value={r.v as number | null} onChange={(v) => set({ v })} /></div></>}</Rows>
        {!f.length && <Button variant="outline" className="justify-self-start" onClick={() => put({ scenarios: [{ name: 'Xấu nhất', p: 20, v: null }, { name: 'Cơ sở', p: 50, v: null }, { name: 'Tốt nhất', p: 30, v: null }] })}>Dùng mẫu 3 kịch bản</Button>}
        {f.length > 0 && <Notice tone={sum === 100 ? 'info' : 'error'}>{sum === 100 ? <>Giá trị kỳ vọng: <b>{nf(ev)} ₫</b>. Đây là trung bình có trọng số, không phải kết quả bạn sẽ nhận được.</> : `Tổng xác suất đang là ${sum}%, cần bằng 100%.`}</Notice>}
        {area('base', 'Tỷ lệ nền', 'Những việc tương tự trước đây thường kết thúc ra sao?')}{area('survive', 'Nếu kịch bản xấu nhất xảy ra, tôi còn đi tiếp được không?')}
      </div>
    }
    case 'opportunity': return <div className="grid gap-4">
      <Rows rows={rows('options')} onChange={(options) => put({ options })} add="Thêm cách dùng khác cho cùng nguồn lực" blank={{ name: '', value: '' }}>{(r, set) => <><div className="sm:col-span-6"><Input aria-label="Phương án" placeholder="Phương án" value={r.name as string} onChange={(e) => set({ name: e.target.value })} /></div><div className="sm:col-span-6"><Input aria-label="Giá trị ước tính" placeholder="Giá trị ước tính" value={r.value as string} onChange={(e) => set({ value: e.target.value })} /></div></>}</Rows>
      {area('statement', 'Tôi chọn… và chấp nhận từ bỏ…')}{area('none', 'Nếu không làm gì trong 90 ngày thì sao?')}</div>
    case 'pareto': {
      const f = rows('factors'), total = f.reduce((n, r) => n + Number(r.share ?? 0), 0), sorted = [...f].filter((r) => r.name).sort((x, y) => Number(y.share ?? 0) - Number(x.share ?? 0))
      let c = 0
      const vital: string[] = []
      for (const r of sorted) { if (total && c / total >= 0.8) break; c += Number(r.share ?? 0); vital.push(r.name as string) }
      return <div className="grid gap-4">
        <Rows rows={f} onChange={(factors) => put({ factors })} add="Thêm yếu tố" blank={{ name: '', share: null }}>{(r, set) => <><div className="sm:col-span-8"><Input aria-label="Yếu tố" placeholder="Yếu tố" value={r.name as string} onChange={(e) => set({ name: e.target.value })} /></div><div className="sm:col-span-4"><NumberInput aria-label="Mức đóng góp" placeholder="Mức đóng góp" min={0} value={r.share as number | null} onChange={(share) => set({ share })} /></div></>}</Rows>
        {total > 0 && <Notice>{vital.length} trong {sorted.length} yếu tố tạo ra khoảng {nf((c / total) * 100)}% kết quả: <b>{vital.join(', ')}</b>.</Notice>}
        {area('source', 'Con số trên đến từ dữ liệu hay cảm giác?')}{area('cut', 'Tôi sẽ giảm hoặc bỏ yếu tố nào?')}</div>
    }
    case 'meta': {
      const on = (a.biases as string[]) ?? []
      return <div className="grid gap-4">
        <fieldset><legend className="mb-1 text-sm font-medium">Thiên kiến có thể đang ảnh hưởng</legend><div className="grid gap-x-6 sm:grid-cols-2">{biases.map((b) => <Check key={b.slug} checked={on.includes(b.title)} onChange={(v) => put({ biases: v ? [...on, b.title] : on.filter((x) => x !== b.title) })}><span className="font-medium">{b.title}</span><span className="block text-[13px] text-mute">{b.subtitle}</span></Check>)}</div></fieldset>
        <Field label="Mức chắc chắn vào kết luận hiện tại (%)">{(i) => <Range id={i} min={0} max={100} value={(a.confidence as number) ?? null} onChange={(confidence) => put({ confidence })} />}</Field>
        {area('disprove', 'Bằng chứng nào sẽ khiến tôi đổi ý?')}{area('state', 'Trạng thái cảm xúc khi phân tích và nó đẩy tôi về hướng nào?')}</div>
    }
    case 'longterm': return <div className="grid gap-4">{area('y3', 'Sau 3 năm')}{area('y5', 'Sau 5 năm')}{area('y10', 'Sau 10 năm')}{area('kind', 'Điều gì tích luỹ, điều gì bào mòn?')}</div>
    case 'synthesis': return <div className="grid gap-4"><Digest t={t} />{area('conclusion', 'Kết luận trong 3 câu')}{area('action', 'Hướng hành động')}{area('first_step', 'Bước đầu tiên trong 48 giờ')}{area('wrong', 'Tôi sẽ biết mình sai khi…')}</div>
  }
}

/** Gom tự động các ý mạnh nhất từ những lăng kính đã điền. */
function Digest({ t }: { t: T }) {
  const g = (l: Lens) => (t.analysis[l] as A) ?? {}
  const out: [string, string][] = []
  const facts = (g('first').facts as Row[]) ?? []
  const untested = facts.filter((f) => f.kind !== 'fact' && f.text).map((f) => f.text)
  if (untested.length) out.push(['Chưa kiểm chứng', untested.join('; ')])
  const push = (label: string, v: unknown) => { if (typeof v === 'string' && v.trim()) out.push([label, v]) }
  push('Hệ quả cấp 2', g('second').l2)
  const fail = [...((g('inversion').failures as Row[]) ?? [])].filter((f) => f.text).sort((x, y) => Number(y.p) * Number(y.d) - Number(x.p) * Number(x.d))[0]
  if (fail) out.push(['Rủi ro lớn nhất', `${fail.text}${fail.prevent ? ` (chặn bằng: ${fail.prevent})` : ''}`])
  push('Điểm nghẽn', g('systems').bottleneck); push('Đánh đổi', g('opportunity').statement)
  const b = (g('meta').biases as string[]) ?? []
  if (b.length) out.push(['Thiên kiến cần canh', b.join(', ')])
  push('Sau 10 năm', g('longterm').y10)
  if (!out.length) return <Notice>Chưa có dữ liệu để gom. Hãy điền ít nhất một lăng kính trước khi tổng hợp.</Notice>
  return <dl className="grid gap-3 rounded-xl bg-soft p-4">{out.map(([k, v]) => <div key={k} className="grid gap-x-4 sm:grid-cols-[150px_1fr]"><dt className="text-sm text-mute">{k}</dt><dd className="whitespace-pre-line">{v}</dd></div>)}</dl>
}
function SynthesisActions({ t, a, set }: { t: T; a: A; set: (p: Partial<T>) => void }) {
  const s = (k: string) => (a[k] as string) ?? ''
  const title = t.title || t.problem
  const g = (l: Lens) => (t.analysis[l] as A) ?? {}
  return (
    <Card title="Chuyển thành hành động">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => openEditor('decisions', { preset: { title, goal: t.goal, assumptions: t.assumptions, evidence: t.data_available, final_choice: '', rationale: s('conclusion'), opportunity_cost: (g('opportunity').statement as string) ?? '', thinking_session_id: t.id } })}><Scale className="size-4" />Tạo quyết định</Button>
        <Button variant="outline" onClick={() => openEditor('leverage_opportunities', { preset: { title, description: s('conclusion'), next_step: s('first_step'), thinking_session_id: t.id } })}><Radar className="size-4" />Tạo cơ hội</Button>
        <Button variant="outline" onClick={() => openEditor('experiments', { preset: { title: `Kiểm chứng: ${title}`, hypothesis: s('action') || t.assumptions, method: s('first_step'), kill_criteria: s('wrong') } })}><FlaskConical className="size-4" />Tạo thử nghiệm</Button>
        <Button variant={t.status === 'done' ? 'ghost' : 'primary'} onClick={() => { set({ status: t.status === 'done' ? 'draft' : 'done' }); toast(t.status === 'done' ? 'Đã mở lại phiên.' : 'Đã đánh dấu hoàn tất phân tích.') }}>{t.status === 'done' ? 'Mở lại phiên' : 'Hoàn tất phân tích'}</Button>
      </div>
    </Card>
  )
}
