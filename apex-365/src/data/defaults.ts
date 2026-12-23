import { BLOCKS, type BlockId, type BlockState, type Tables, type TableName, AI_SOURCES, type AiSource } from './types'
import { today } from '@/lib/dates'

export const DEFAULT_WIDGETS = ['focus', 'checklist', 'weekly', 'leverage', 'assets', 'thinking', 'decisions', 'reviews', 'chain'].map((id) => ({ id, on: true }))
export const emptyBlocks = () =>
  Object.fromEntries(BLOCKS.map((b) => [b, { done: false, seconds: 0, notes: '', checks: [false, false, false] }])) as unknown as Record<BlockId, BlockState>
const meta = () => ({ tags: [] as string[], favorite: false, archived: false })

type Shape<T extends TableName> = Omit<Tables[T], 'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'>
const D: { [T in TableName]: () => Shape<T> } = {
  profiles: () => ({ full_name: '', role_title: '', company: '', vision: '' }),
  user_settings: () => ({
    theme: 'system', timezone: 'Asia/Ho_Chi_Minh', program_start_date: null, widgets: DEFAULT_WIDGETS, onboarded: false,
    ai_permissions: Object.fromEntries(AI_SOURCES.map((s) => [s, false])) as Record<AiSource, boolean>,
  }),
  knowledge_articles: () => ({ slug: '', category_id: 'personal', group_name: 'Ghi chú của tôi', title: '', subtitle: '', summary: '', attribution: 'personal', source_note: '', sections: [], ...meta() }),
  article_progress: () => ({ article_slug: '', status: 'reading', favorite: false, notes: '', exercise_answer: '', review_stage: 0, next_review_on: null, last_read_on: null }),
  daily_sessions: () => ({ session_date: today(), blocks: emptyBlocks(), article_slug: null }),
  daily_tasks: () => ({ session_id: '', title: '', done: false, position: 0 }),
  daily_reflections: () => ({ session_id: '', main_problem: '', assumption: '', possible_bias: '', principle: '', leverage_idea: '', experiment_idea: '', action: '', asset_created: '', lesson: '', tomorrow_priority: '' }),
  thinking_sessions: () => ({ title: '', problem: '', context: '', goal: '', assumptions: '', constraints: '', data_available: '', analysis: {}, status: 'draft', ...meta() }),
  decisions: () => ({
    title: '', decision_type: 'type2', goal: '', options: [], evidence: '', assumptions: '', probability: null, upside: '', downside: '', opportunity_cost: '', reversibility: null,
    final_choice: '', rationale: '', decided_on: null, review_on: null, status: 'open', project_id: null, thinking_session_id: null, opportunity_id: null, ...meta(),
  }),
  decision_outcomes: () => ({ decision_id: '', result: 'partial', actual_result: '', lesson: '', info_quality: 3, reasoning_quality: 3, alternatives_quality: 3, luck_factor: '', reviewed_on: today() }),
  leverage_opportunities: () => ({
    title: '', description: '', leverage_type: 'technology', impact: 5, scalability: 5, repeatability: 5, compounding: 5, risk_control: 5, time_efficiency: 5,
    max_loss: '', next_step: '', status: 'idea', article_slug: null, thinking_session_id: null, ...meta(),
  }),
  experiments: () => ({ title: '', hypothesis: '', method: '', success_metric: '', kill_criteria: '', budget: null, start_on: null, end_on: null, status: 'planned', result: '', lesson: '', article_slug: null, opportunity_id: null, ...meta() }),
  projects: () => ({
    title: '', project_type: 'business', stage: 'idea', goal: '', context: '', problem: '', value_created: '', target_customer: '', leverage_used: [], resources: '', cost: null, expected_revenue: null,
    actual_revenue: null, risks: '', kpi: '', results: '', lessons: '', start_on: null, due_on: null, opportunity_id: null, experiment_id: null, ...meta(),
  }),
  project_tasks: () => ({ project_id: '', kind: 'task', title: '', done: false, due_on: null, done_on: null, position: 0 }),
  assets: () => ({ title: '', asset_type: 'knowledge', description: '', created_on: today(), project_id: null, use_value: '', reusability: 5, completeness: 50, usage_count: 0, last_used_on: null, economic_value: null, status: 'draft', url: '', ...meta() }),
  weekly_reviews: () => ({ period_key: '', period_start: today(), completed: false, biggest_win: '', biggest_problem: '', bottleneck: '', wrong_assumptions: '', leverage_opportunity: '', new_assets: '', stop_doing: '', priorities: ['', '', ''] }),
  monthly_reviews: () => ({
    period_key: '', period_start: today(), completed: false, thinking_quality: null, decision_quality: null, leverage_capability: null, experiment_velocity: null, asset_growth: null,
    system_independence: null, compounding_progress: null, highlights: '', adjustments: '', next_focus: '',
  }),
  quarterly_reviews: () => ({
    period_key: '', period_start: today(), completed: false, system_score: null, goal_score: null, asset_score: null, leverage_score: null, system_review: '', goal_review: '', asset_review: '',
    leverage_review: '', reallocation: '', priorities: ['', '', ''],
  }),
  annual_reviews: () => ({ period_key: '', period_start: today(), completed: false, summary: '', capability_review: '', asset_review: '', decision_review: '', project_review: '', next_strategy: '', priorities: ['', '', ''] }),
  goals: () => ({ title: '', horizon: 'quarter', period_key: '', metric: '', target: null, current: null, status: 'active', notes: '', source_review: null, ...meta() }),
  notifications: () => ({ key: '', title: '', body: '', link: '/', read: false, due_on: null }),
  ai_conversations: () => ({ title: '', mode: 'thinking' }),
  ai_messages: () => ({ conversation_id: '', role: 'user', content: '', context_text: '', context_sources: [] }),
  program_progress: () => ({ month: 1, milestones: [false, false, false, false], notes: '', experiment_result: '', output_note: '', kpi_values: [], completed_on: null }),
}

/** Bảng có khoá tự nhiên: id suy ra từ khoá nên hai thiết bị cùng tạo "phiên hôm nay" vẫn ra một bản ghi. */
export const NATURAL_KEY: Partial<Record<TableName, string>> = {
  article_progress: 'article_slug', daily_sessions: 'session_date', daily_reflections: 'session_id', decision_outcomes: 'decision_id',
  weekly_reviews: 'period_key', monthly_reviews: 'period_key', quarterly_reviews: 'period_key', annual_reviews: 'period_key',
  notifications: 'key', program_progress: 'month',
}

/** Băm ổn định thành UUID (cyrb128). Chỉ dùng để định danh, không dùng cho bảo mật. */
export function stableId(...parts: (string | number)[]): string {
  const s = parts.join('|')
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i)
    a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233)
    c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179)
  }
  a = Math.imul(c ^ (a >>> 18), 597399067); b = Math.imul(d ^ (b >>> 22), 2869860233)
  c = Math.imul(a ^ (c >>> 17), 951274213); d = Math.imul(b ^ (d >>> 19), 2716044179)
  const h = [a ^ b ^ c ^ d, b ^ a, c ^ a, d ^ a].map((n) => (n >>> 0).toString(16).padStart(8, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-8${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`
}

export function idFor(table: TableName, userId: string, row: Record<string, unknown>): string {
  if (table === 'profiles' || table === 'user_settings') return userId
  const key = NATURAL_KEY[table]
  return key ? stableId(userId, table, String(row[key])) : crypto.randomUUID()
}

export function make<T extends TableName>(table: T, userId: string, patch: Partial<Tables[T]>): Tables[T] {
  const now = new Date().toISOString()
  const row = { user_id: userId, created_at: now, updated_at: now, deleted_at: null, ...D[table](), ...patch } as unknown as Tables[T]
  if (!row.id) row.id = idFor(table, userId, row as unknown as Record<string, unknown>)
  return row
}
/** Bổ sung trường còn thiếu cho bản ghi cũ (backup từ phiên bản trước). */
export const normalize = <T extends TableName>(table: T, row: Partial<Tables[T]>): Tables[T] =>
  ({ deleted_at: null, ...D[table](), ...row }) as unknown as Tables[T]
