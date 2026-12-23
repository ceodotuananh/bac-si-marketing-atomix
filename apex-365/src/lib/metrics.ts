import type { BlockId, DailySession, Decision, DecisionOutcome, Experiment, MonthlyReview, Opportunity, ThinkingSession } from '@/data/types'
import { BLOCKS } from '@/data/types'
import { addDays, dayOfTs, monthOf } from './dates'
import { avg } from './utils'

/* ---------- Daily ---------- */
export const blocksDone = (s?: DailySession) => (s ? BLOCKS.filter((b) => s.blocks[b]?.done).length : 0)
export const completion = (s?: DailySession) => blocksDone(s) / BLOCKS.length
export const sessionSeconds = (s: DailySession) => BLOCKS.reduce((n, b) => n + (s.blocks[b]?.seconds ?? 0), 0)
export const isPractice = (s: DailySession) => blocksDone(s) > 0 || sessionSeconds(s) >= 60
/**
 * Chuỗi thực hành có "ngày phục hồi": nghỉ đúng 1 ngày giữa hai ngày thực hành không làm mất chuỗi
 * (và không được tính vào chuỗi). Nghỉ từ 2 ngày liên tiếp thì bắt đầu chuỗi mới.
 */
export function streak(sessions: DailySession[], todayIso: string): number {
  const days = new Set(sessions.filter(isPractice).map((s) => s.session_date))
  let d = todayIso
  // Hôm nay chưa làm không tính là lỡ.
  if (!days.has(d)) d = addDays(d, -1)
  let n = 0, rest = 0
  while (rest < 2) {
    if (days.has(d)) { n++; rest = 0 } else rest++
    d = addDays(d, -1)
  }
  return n
}
/** Tỷ lệ hoàn thành trung bình trên số ngày đã trôi qua của kỳ (không tính ngày tương lai / trước khi bắt đầu). */
export function periodCompletion(sessions: DailySession[], start: string, end: string, todayIso: string, programStart?: string | null) {
  const from = programStart && programStart > start ? programStart : start
  const to = end < todayIso ? end : todayIso
  if (from > to) return null
  const by = new Map(sessions.map((s) => [s.session_date, s]))
  let n = 0, sum = 0
  for (let d = from; d <= to; d = addDays(d, 1)) { n++; sum += completion(by.get(d)) }
  return sum / n
}
export const blockSeconds = (sessions: DailySession[]) =>
  Object.fromEntries(BLOCKS.map((b) => [b, sessions.reduce((n, s) => n + (s.blocks[b]?.seconds ?? 0), 0)])) as Record<BlockId, number>

/* ---------- Leverage ---------- */
type Scores = Pick<Opportunity, 'impact' | 'scalability' | 'repeatability' | 'compounding' | 'risk_control' | 'time_efficiency'>
/**
 * L = (Impact × Scalability × Repeatability × Compounding) / (Risk × Time).
 * Người dùng chấm Risk Control và Time Efficiency (cao = tốt), còn mẫu số cần Risk và Time (cao = xấu),
 * nên quy đổi Risk = 11 − Risk Control, Time = 11 − Time Efficiency. Miền giá trị 0,01 – 10.000.
 */
export const leverageL = (o: Scores) =>
  (o.impact * o.scalability * o.repeatability * o.compounding) / ((11 - o.risk_control) * (11 - o.time_efficiency))
/** Thang log 0–100 để so sánh dễ hơn. Chỉ là chỉ số sàng lọc nội bộ, không phải xác suất. */
export const leverageIndex = (o: Scores) => Math.round(((Math.log10(leverageL(o)) + 2) / 6) * 100)

/* ---------- Decisions ---------- */
export const PROCESS_CHECKS: { label: string; ok: (d: Decision) => boolean }[] = [
  { label: 'Mục tiêu rõ ràng', ok: (d) => !!d.goal.trim() },
  { label: 'Có ít nhất 2 phương án', ok: (d) => d.options.filter((o) => o.name.trim()).length >= 2 },
  { label: 'Có bằng chứng', ok: (d) => !!d.evidence.trim() },
  { label: 'Nêu giả định', ok: (d) => !!d.assumptions.trim() },
  { label: 'Ước lượng xác suất', ok: (d) => d.probability != null },
  { label: 'Xác định Upside', ok: (d) => !!d.upside.trim() },
  { label: 'Xác định Downside', ok: (d) => !!d.downside.trim() },
  { label: 'Tính chi phí cơ hội', ok: (d) => !!d.opportunity_cost.trim() },
  { label: 'Đánh giá mức đảo ngược', ok: (d) => d.reversibility != null },
  { label: 'Có ngày đánh giá lại', ok: (d) => !!d.review_on },
]
export const processCompleteness = (d: Decision) => PROCESS_CHECKS.filter((c) => c.ok(d)).length / PROCESS_CHECKS.length
/** 0–100. Chỉ dựa vào quy trình và thông tin lúc quyết định; cố ý KHÔNG dùng `result`. */
export function processQuality(d: Decision, o?: DecisionOutcome) {
  const c = processCompleteness(d) * 100
  if (!o) return Math.round(c)
  const self = ((o.info_quality + o.reasoning_quality + o.alternatives_quality) / 15) * 100
  return Math.round((c + self) / 2)
}
export type Quadrant = 'earned' | 'unlucky' | 'lucky' | 'deserved'
export const quadrant = (d: Decision, o: DecisionOutcome): Quadrant | null =>
  o.result === 'partial' ? null : processQuality(d, o) >= 60 ? (o.result === 'success' ? 'earned' : 'unlucky') : o.result === 'success' ? 'lucky' : 'deserved'
export type Reviewed = { d: Decision; o: DecisionOutcome }
export const reviewed = (ds: Decision[], os: DecisionOutcome[]): Reviewed[] => {
  const by = new Map(os.map((o) => [o.decision_id, o]))
  return ds.flatMap((d) => { const o = by.get(d.id); return o ? [{ d, o }] : [] })
}
const hit = { success: 1, partial: 0.5, failure: 0 } as const
/** Brier score: 0 = dự báo hoàn hảo, 0,25 = tương đương luôn đoán 50%. */
export const brier = (rs: Reviewed[]) => avg(rs.filter((r) => r.d.probability != null).map((r) => (r.d.probability! / 100 - hit[r.o.result]) ** 2))
export const calibration = (rs: Reviewed[]) =>
  [[0, 40], [40, 60], [60, 80], [80, 101]].map(([a, b]) => {
    const g = rs.filter((r) => r.d.probability != null && r.d.probability >= a && r.d.probability < b)
    return { label: `${a}–${b === 101 ? 100 : b}%`, n: g.length, predicted: avg(g.map((r) => r.d.probability!)), actual: g.length ? avg(g.map((r) => hit[r.o.result]))! * 100 : null }
  })

/* ---------- Thinking ---------- */
export const LENSES = ['first', 'second', 'inversion', 'systems', 'probabilistic', 'opportunity', 'pareto', 'meta', 'longterm', 'synthesis'] as const
export type Lens = (typeof LENSES)[number]
const filled = (v: unknown): boolean =>
  typeof v === 'string' ? v.trim() !== '' : Array.isArray(v) ? v.some(filled) : v && typeof v === 'object' ? Object.values(v).some((x) => typeof x !== 'number' && filled(x)) : v === true
export const lensDone = (t: ThinkingSession, l: Lens) => filled(t.analysis[l])
export const thinkingDepth = (t: ThinkingSession) => LENSES.filter((l) => lensDone(t, l)).length / LENSES.length

/**
 * Thinking Score (0–100) của một tháng = trung bình có trọng số các thành phần có dữ liệu:
 * tự chấm Thinking Quality (40), chất lượng quy trình quyết định (30), độ sâu phiên phân tích (30).
 */
export function thinkingScore(month: string, x: { monthly: MonthlyReview[]; decisions: Decision[]; outcomes: DecisionOutcome[]; thinking: ThinkingSession[] }) {
  const m = x.monthly.find((r) => r.period_key === month)?.thinking_quality
  const by = new Map(x.outcomes.map((o) => [o.decision_id, o]))
  const dq = avg(x.decisions.filter((d) => monthOf(d.decided_on ?? dayOfTs(d.created_at)) === month).map((d) => processQuality(d, by.get(d.id))))
  const td = avg(x.thinking.filter((t) => monthOf(dayOfTs(t.created_at)) === month).map((t) => thinkingDepth(t) * 100))
  const parts = ([[m == null ? null : m * 10, 40], [dq, 30], [td, 30]] as [number | null, number][]).filter((p) => p[0] != null)
  const w = parts.reduce((n, p) => n + p[1], 0)
  return { score: w ? Math.round(parts.reduce((n, p) => n + p[0]! * p[1], 0) / w) : null, self: m == null ? null : m * 10, decision: dq, depth: td }
}
export const experimentDone = (e: Experiment) => ['success', 'failed', 'inconclusive'].includes(e.status)
/** Khoảng lặp ôn tập (ngày). */
export const REVIEW_GAPS = [1, 7, 21, 60, 120]
