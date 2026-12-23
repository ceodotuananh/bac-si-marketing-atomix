import { beforeEach, describe, expect, it } from 'vitest'
import { addDays, parseVnDate, periodOf, shiftPeriod } from '@/lib/dates'
import { matches, toCsv } from '@/lib/utils'
import { brier, calibration, leverageIndex, leverageL, periodCompletion, processQuality, quadrant, streak, thinkingScore } from '@/lib/metrics'
import { emptyBlocks, make, normalize, stableId } from '@/data/defaults'
import { db } from '@/data/store'
import { TABLES, type DailySession, type TableName, type Tables } from '@/data/types'
import type { Repository } from '@/data/repository'
import { ARTICLES, wordCount } from '@/content'
import { PROGRAM, programDay } from '@/content/program'
import { buildContext } from '@/data/aiContext'

const U = '11111111-1111-4111-8111-111111111111', V = '22222222-2222-4222-8222-222222222222'
const day = (d: string, n = 1) => { const b = emptyBlocks(); (Object.keys(b) as (keyof typeof b)[]).slice(0, n).forEach((k) => { b[k].done = true }); return make('daily_sessions', U, { session_date: d, blocks: b }) as DailySession }

describe('ngày tháng', () => {
  it('kỳ tuần, quý và biên năm', () => {
    expect(periodOf('week', '2027-01-01')).toMatchObject({ key: '2026-W53', start: '2026-12-28', end: '2027-01-03' })
    expect(shiftPeriod('month', periodOf('month', '2026-01-15'), -1).key).toBe('2025-12')
    expect(periodOf('quarter', '2028-02-29')).toMatchObject({ key: '2028-Q1', end: '2028-03-31' })
  })
  it('đọc ngày DD/MM/YYYY', () => { expect(parseVnDate('5/3/2026')).toBe('2026-03-05'); expect(parseVnDate('31/02/2026')).toBeNull() })
})
describe('chuỗi thực hành', () => {
  const t = '2026-06-10'
  it('nghỉ 1 ngày không mất chuỗi, nghỉ 2 ngày thì bắt đầu lại', () => {
    expect(streak([day('2026-06-09'), day('2026-06-07'), day('2026-06-06')], t)).toBe(3)
    expect(streak([day('2026-06-09'), day('2026-06-06')], t)).toBe(1)
    expect(streak([], t)).toBe(0)
  })
  it('tỷ lệ kỳ không tính tương lai và trước ngày bắt đầu', () => {
    expect(periodCompletion([day('2026-06-10', 6)], '2026-06-08', '2026-06-14', t, '2026-06-09')).toBe(0.5)
    expect(periodCompletion([], '2026-06-11', '2026-06-14', t)).toBeNull()
  })
})
describe('đòn bẩy', () => {
  const s = (n: number) => ({ impact: n, scalability: n, repeatability: n, compounding: n, risk_control: n, time_efficiency: n })
  it('đúng công thức và thang 0–100', () => {
    expect(leverageL({ ...s(5), impact: 8, risk_control: 9, time_efficiency: 6 })).toBe((8 * 125) / (2 * 5))
    expect([leverageIndex(s(1)), leverageIndex(s(10))]).toEqual([0, 100])
  })
})
describe('quyết định', () => {
  const full = make('decisions', U, { title: 'D', goal: 'g', options: [{ name: 'a', upside: '', downside: '' }, { name: 'b', upside: '', downside: '' }], evidence: 'e', assumptions: 'a', probability: 70, upside: 'u', downside: 'd', opportunity_cost: 'o', reversibility: 3, review_on: '2026-01-01' })
  const out = (result: 'success' | 'failure', q = 4) => make('decision_outcomes', U, { decision_id: full.id, result, info_quality: q, reasoning_quality: q, alternatives_quality: q })
  it('chất lượng không phụ thuộc kết quả', () => {
    expect(processQuality(full, out('success'))).toBe(processQuality(full, out('failure')))
    expect(quadrant(full, out('failure'))).toBe('unlucky')
    expect(quadrant(make('decisions', U, { title: 'x' }), out('success', 2))).toBe('lucky')
  })
  it('Brier và calibration', () => {
    expect(brier([{ d: full, o: out('success') }])).toBeCloseTo(0.09)
    expect(calibration([{ d: full, o: out('success') }])[2]).toMatchObject({ n: 1, predicted: 70, actual: 100 })
  })
  it('Thinking Score bỏ qua thành phần thiếu dữ liệu', () => {
    const none = { monthly: [], decisions: [], outcomes: [], thinking: [] }
    expect(thinkingScore('2026-01', none).score).toBeNull()
    expect(thinkingScore('2026-01', { ...none, monthly: [make('monthly_reviews', U, { period_key: '2026-01', thinking_quality: 7 })] }).score).toBe(70)
  })
})
describe('tiện ích', () => {
  it('tìm không dấu', () => { expect(matches('don bay', 'Đòn bẩy')).toBe(true); expect(matches('xyz', 'Đòn bẩy')).toBe(false) })
  it('CSV thoát ký tự và chặn công thức', () => expect(toCsv([{ a: '=1+1', b: 'x,"y"', c: -5 }], ['a', 'b', 'c'].map((k) => ({ key: k, label: k })))).toBe(`a,b,c\r\n'=1+1,"x,""y""",-5`))
  it('id ổn định và đúng dạng UUID', () => { expect(stableId('a', 1)).toBe(stableId('a', 1)); expect(stableId('a', 1)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/) })
})
describe('nội dung', () => {
  it('81 bài đủ dài, slug không trùng, thiên kiến đủ 9 mục, phương pháp đủ 7 mục', () => {
    expect(ARTICLES).toHaveLength(81)
    expect(new Set(ARTICLES.map((a) => a.slug)).size).toBe(81)
    expect(Math.min(...ARTICLES.map(wordCount))).toBeGreaterThan(200)
    const by = (c: string) => ARTICLES.filter((a) => a.category_id === c)
    expect(by('biases')).toHaveLength(12); expect(by('methods')).toHaveLength(10); expect(by('leverage')).toHaveLength(5); expect(by('models')).toHaveLength(16)
    expect(by('biases').every((a) => a.sections.length >= 9)).toBe(true); expect(by('methods').every((a) => a.sections.length >= 7)).toBe(true)
    expect(JSON.stringify(ARTICLES)).not.toMatch(/lorem|placeholder|TODO/i)
  })
  it('chương trình phủ 365 ngày và chỉ trỏ tới bài có thật', () => {
    const slugs = new Set(ARTICLES.map((a) => a.slug)), seen = new Set<number>()
    for (let i = 0; i < 365; i++) { const p = programDay('2026-01-01', addDays('2026-01-01', i))!; expect(p.day).toBe(i + 1); expect(p.finished).toBe(false); expect(slugs.has(p.articleSlug)).toBe(true); seen.add(p.month.month) }
    expect(seen.size).toBe(12); expect(programDay('2026-01-01', '2027-01-01')!.finished).toBe(true); expect(programDay('2026-01-02', '2026-01-01')).toBeNull()
    expect(PROGRAM.every((m) => m.goals.length && m.theory && m.caseStudy.body && m.exercises.length && m.experiment.kill && m.outputs.length && m.kpis.length && m.weeks.length === 4 && m.review.length)).toBe(true)
  })
})

class Mem implements Repository {
  readonly kind = 'local' as const
  t = Object.fromEntries(TABLES.map((x) => [x, new Map()])) as unknown as Record<TableName, Map<string, unknown>>
  fail = false; log: string[] = []
  async loadAll() { return Object.fromEntries(TABLES.map((x) => [x, [...this.t[x].values()]])) as { [T in TableName]: Tables[T][] } }
  async upsert(t: TableName, rows: { id: string }[]) { if (this.fail) throw new Error('mất mạng'); this.log.push(t); rows.forEach((r) => this.t[t].set(r.id, structuredClone(r))) }
  async remove(t: TableName, ids: string[]) { ids.forEach((i) => this.t[t].delete(i)) }
}
describe('store', () => {
  let m: Mem
  beforeEach(async () => { db.reset(); m = new Mem(); await db.init(m, U) })
  it('ghi rồi đọc lại', async () => {
    const o = db.insert('leverage_opportunities', { title: 'O' }); db.update('leverage_opportunities', o.id, { impact: 9 }); await db.flush()
    db.reset(); await db.init(m, U)
    expect(db.get('leverage_opportunities', o.id)?.impact).toBe(9)
  })
  it('lưu cha trước con', async () => {
    const o = db.insert('leverage_opportunities', { title: 'O' }), p = db.insert('projects', { title: 'P', opportunity_id: o.id }); db.insert('assets', { title: 'A', project_id: p.id }); await db.flush()
    expect(m.log).toEqual(['leverage_opportunities', 'projects', 'assets'])
  })
  it('mất mạng thì giữ lại và thử lại được', async () => {
    m.fail = true; db.insert('goals', { title: 'G' }); await db.flush()
    expect(db.save).toBe('error'); expect(db.pending()).toBe(true)
    m.fail = false; await db.flush()
    expect(db.save).toBe('saved'); expect(m.t.goals.size).toBe(1)
  })
  it('một ngày chỉ có một phiên', () => { const a = db.insert('daily_sessions', { session_date: '2026-01-01' }), b = db.insert('daily_sessions', { session_date: '2026-01-01' }); expect(a.id).toBe(b.id); expect(db.rows('daily_sessions')).toHaveLength(1) })
  it('thùng rác và xoá vĩnh viễn', () => {
    const p = db.insert('projects', { title: 'P' }); db.insert('project_tasks', { project_id: p.id, title: 'T' }); const a = db.insert('assets', { title: 'A', project_id: p.id })
    db.trash('projects', p.id); expect(db.rows('projects')).toHaveLength(0); db.restore('projects', p.id); expect(db.rows('projects')).toHaveLength(1)
    db.purge('projects', p.id); expect(db.rows('project_tasks')).toHaveLength(0); expect(db.get('assets', a.id)?.project_id).toBeNull()
  })
  it('sao lưu → khôi phục sang tài khoản khác giữ liên kết, nhập lại không trùng', async () => {
    const s = db.insert('daily_sessions', { session_date: '2026-01-01' }); db.insert('daily_reflections', { session_id: s.id, lesson: 'L' })
    const p = db.insert('projects', { title: 'P' }); db.insert('assets', { title: 'A', project_id: p.id })
    const file = JSON.parse(JSON.stringify(db.exportAll()))
    await db.flush(); db.reset(); await db.init(new Mem(), V)
    db.importAll(file, 'merge'); db.importAll(file, 'merge')
    expect(db.rows('assets')).toHaveLength(1); expect(db.rows('assets')[0]).toMatchObject({ user_id: V, project_id: db.rows('projects')[0].id }); expect(db.rows('projects')[0].id).not.toBe(p.id)
    expect(db.rows('daily_reflections')[0].session_id).toBe(db.rows('daily_sessions')[0].id)
    db.insert('goals', { title: 'thừa' }); db.importAll(file, 'replace'); expect(db.rows('goals')).toHaveLength(0)
    expect(() => db.importAll({ app: 'khác' }, 'merge')).toThrow(); expect(() => db.importAll({ app: 'apex-365', tables: { goals: [{ id: 1 }] } }, 'merge')).toThrow()
  })
  it('bổ sung trường thiếu của bản ghi cũ', () => expect(normalize('goals', { id: 'x', title: 'G' })).toMatchObject({ tags: [], status: 'active' }))
  it('ngữ cảnh AI chỉ gồm nguồn đã chọn, không có hồ sơ', () => {
    db.insert('profiles', { full_name: 'TênBíMật' }); db.insert('decisions', { title: 'Mở chi nhánh' }); db.insert('assets', { title: 'Mẫu báo giá', url: 'https://noi-bo' })
    const c = buildContext(['decisions']); expect(c).toContain('Mở chi nhánh'); expect(c).not.toContain('Mẫu báo giá')
    expect(buildContext(['assets', 'reviews'])).not.toMatch(/TênBíMật|noi-bo/)
  })
})
