import { db } from './store'
import type { AiSource } from './types'
import { ARTICLES } from '@/content'
import { ASSET_TYPE, DECISION_STATUS, EXP_STATUS, OPP_STATUS, RESULT, STAGES } from './specs'
import { leverageIndex, processQuality } from '@/lib/metrics'
import { addDays, fmtDate, today } from '@/lib/dates'

export const SOURCE_LABEL: Record<AiSource, string> = { daily: 'Daily Journal', thinking: 'Thinking OS', knowledge: 'Knowledge Base', decisions: 'Decision Journal', leverage: 'Leverage Radar', projects: 'Projects', assets: 'Assets', reviews: 'Reviews' }
export const SOURCE_SCOPE: Record<AiSource, string> = {
  daily: 'Nhật ký 7 ngày gần nhất', thinking: '3 phiên phân tích mới nhất', knowledge: 'Ghi chú và bài làm của 5 bài gần nhất', decisions: '5 quyết định mới nhất kèm kết quả',
  leverage: '10 cơ hội điểm cao và 5 thử nghiệm mới', projects: 'Dự án đang chạy', assets: '15 tài sản dùng nhiều nhất', reviews: 'Weekly và Monthly Review gần nhất, mục tiêu đang theo đuổi',
}
const cut = (s: string, n = 400) => { const x = s.replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n)}…` : x }
/** "nhãn: giá trị", bỏ trường trống để không gửi dữ liệu thừa. */
const line = (...kv: [string, unknown][]) => kv.filter(([, v]) => v != null && String(v).trim() !== '').map(([k, v]) => `${k}: ${cut(String(v))}`).join(' | ')
const flat = (v: unknown): string => (typeof v === 'string' ? v : Array.isArray(v) ? v.map(flat).filter(Boolean).join('; ') : v && typeof v === 'object' ? Object.values(v).map(flat).filter(Boolean).join(', ') : typeof v === 'number' ? String(v) : '')
const newest = <T extends { updated_at: string; archived?: boolean }>(xs: T[], n: number) => xs.filter((x) => !x.archived).sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, n)

const B: Record<AiSource, () => string[]> = {
  daily: () => {
    const s = new Map(db.rows('daily_sessions').filter((x) => x.session_date >= addDays(today(), -6)).map((x) => [x.id, x.session_date]))
    return db.rows('daily_reflections').filter((r) => s.has(r.session_id)).sort((a, b) => s.get(a.session_id)!.localeCompare(s.get(b.session_id)!)).map((r) => line(['Ngày', fmtDate(s.get(r.session_id))], ['Vấn đề', r.main_problem], ['Giả định', r.assumption], ['Thiên kiến', r.possible_bias], ['Nguyên lý', r.principle], ['Đòn bẩy', r.leverage_idea], ['Thử nghiệm', r.experiment_idea], ['Hành động', r.action], ['Tài sản', r.asset_created], ['Bài học', r.lesson], ['Ưu tiên ngày mai', r.tomorrow_priority]))
  },
  thinking: () => newest(db.rows('thinking_sessions'), 3).map((t) => line(['Phiên', t.title], ['Vấn đề', t.problem], ['Bối cảnh', t.context], ['Mục tiêu', t.goal], ['Giả định', t.assumptions], ['Ràng buộc', t.constraints], ['Dữ liệu', t.data_available], ...Object.entries(t.analysis).map(([k, v]): [string, string] => [k, flat(v)]))),
  knowledge: () => newest(db.rows('article_progress').filter((p) => p.notes.trim() || p.exercise_answer.trim()), 5).map((p) => line(['Bài', ARTICLES.find((a) => a.slug === p.article_slug)?.title ?? p.article_slug], ['Ghi chú', p.notes], ['Bài làm', p.exercise_answer])),
  decisions: () => { const o = new Map(db.rows('decision_outcomes').map((x) => [x.decision_id, x])); return newest(db.rows('decisions'), 5).map((d) => { const r = o.get(d.id); return line(['Quyết định', d.title], ['Loại', d.decision_type], ['Trạng thái', DECISION_STATUS[d.status]], ['Mục tiêu', d.goal], ['Phương án', flat(d.options)], ['Bằng chứng', d.evidence], ['Giả định', d.assumptions], ['Xác suất tự ước lượng', d.probability != null ? `${d.probability}%` : ''], ['Upside', d.upside], ['Downside', d.downside], ['Chi phí cơ hội', d.opportunity_cost], ['Đã chọn', d.final_choice], ['Lý do', d.rationale], ['Điểm quy trình', processQuality(d, r)], ['Kết quả', r && RESULT[r.result]], ['Thực tế', r?.actual_result], ['Bài học', r?.lesson]) }) },
  leverage: () => [...db.rows('leverage_opportunities').filter((o) => !o.archived && o.status !== 'rejected').sort((a, b) => leverageIndex(b) - leverageIndex(a)).slice(0, 10).map((o) => line(['Cơ hội', o.title], ['Trạng thái', OPP_STATUS[o.status]], ['Index', leverageIndex(o)], ['Điểm I/S/R/C/RC/TE', [o.impact, o.scalability, o.repeatability, o.compounding, o.risk_control, o.time_efficiency].join('/')], ['Mô tả', o.description], ['Lỗ tối đa', o.max_loss])),
    ...newest(db.rows('experiments'), 5).map((e) => line(['Thử nghiệm', e.title], ['Trạng thái', EXP_STATUS[e.status]], ['Giả thuyết', e.hypothesis], ['Thước đo', e.success_metric], ['Kết quả', e.result], ['Bài học', e.lesson]))],
  projects: () => db.rows('projects').filter((p) => !p.archived && p.stage !== 'completed').slice(0, 10).map((p) => { const k = db.rows('project_tasks').filter((t) => t.project_id === p.id); return line(['Dự án', p.title], ['Giai đoạn', STAGES[p.stage]], ['Mục tiêu', p.goal], ['Vấn đề', p.problem], ['KPI', p.kpi], ['Rủi ro', p.risks], ['Tiến độ', k.length ? `${k.filter((t) => t.done).length}/${k.length}` : ''], ['Hạn', p.due_on && fmtDate(p.due_on)]) }),
  assets: () => db.rows('assets').filter((a) => !a.archived).sort((a, b) => b.usage_count - a.usage_count).slice(0, 15).map((a) => line(['Tài sản', a.title], ['Nhóm', ASSET_TYPE[a.asset_type]], ['Hoàn thiện', `${a.completeness}%`], ['Đã dùng', `${a.usage_count} lần`], ['Công dụng', a.use_value])),
  reviews: () => {
    const w = [...db.rows('weekly_reviews')].sort((a, b) => b.period_key.localeCompare(a.period_key))[0], m = [...db.rows('monthly_reviews')].sort((a, b) => b.period_key.localeCompare(a.period_key))[0]
    return [w ? line(['Tuần', w.period_key], ['Thành quả', w.biggest_win], ['Vấn đề', w.biggest_problem], ['Điểm nghẽn', w.bottleneck], ['Giả định sai', w.wrong_assumptions], ['Việc dừng', w.stop_doing], ['Ưu tiên', w.priorities.filter(Boolean).join('; ')]) : '',
      m ? line(['Tháng', m.period_key], ['Thinking', m.thinking_quality], ['Decision', m.decision_quality], ['Leverage', m.leverage_capability], ['Experiment', m.experiment_velocity], ['Asset', m.asset_growth], ['System', m.system_independence], ['Compounding', m.compounding_progress], ['Điều chỉnh', m.adjustments], ['Trọng tâm', m.next_focus]) : '',
      ...db.rows('goals').filter((g) => g.status === 'active' && !g.archived).map((g) => line(['Mục tiêu', g.title], ['Kỳ', g.period_key], ['Tiến độ', g.target ? `${g.current ?? 0}/${g.target} ${g.metric}` : '']))].filter(Boolean)
  },
}
/** Văn bản đúng từng chữ sẽ được gửi. Không bao giờ gồm hồ sơ, email hay URL tài sản. */
export const buildContext = (sources: AiSource[]) => sources.map((s) => [s, B[s]().filter(Boolean)] as const).filter(([, l]) => l.length).map(([s, l]) => `## ${SOURCE_LABEL[s]}\n${l.map((x) => `- ${x}`).join('\n')}`).join('\n\n')
