import type { TableName, Tables } from './types'

export type Opt = { value: string; label: string }
export interface FieldSpec {
  k: string; label: string; t: 'text' | 'area' | 'num' | 'date' | 'select' | 'multi' | 'range' | 'tags' | 'ref' | 'options' | 'article'
  opts?: Opt[]; ref?: TableName; hint?: string; term?: string; req?: boolean; half?: boolean; min?: number; max?: number; group?: string
}
const o = (m: Record<string, string>): Opt[] => Object.entries(m).map(([value, label]) => ({ value, label }))

export const OPP_STATUS = { idea: 'Idea', evaluating: 'Evaluating', testing: 'Testing', validated: 'Validated', scaling: 'Scaling', rejected: 'Rejected' }
export const STAGES = { idea: 'Idea', research: 'Research', testing: 'Testing', validated: 'Validated', building: 'Building', scaling: 'Scaling', completed: 'Completed' }
export const EXP_STATUS = { planned: 'Đã lên kế hoạch', running: 'Đang chạy', success: 'Đạt ngưỡng', failed: 'Không đạt', inconclusive: 'Chưa kết luận' }
export const DECISION_STATUS = { open: 'Đang cân nhắc', decided: 'Đã quyết định', reviewed: 'Đã đánh giá' }
export const DECISION_TYPE = { type1: 'Type 1 (một chiều)', type2: 'Type 2 (hai chiều)' }
export const ASSET_TYPE = { knowledge: 'Knowledge', system: 'System', digital: 'Digital', distribution: 'Distribution', economic: 'Economic' }
export const ASSET_STATUS = { draft: 'Bản nháp', active: 'Đang dùng', needs_upgrade: 'Cần nâng cấp', retired: 'Ngừng dùng' }
export const LEVERAGE_TYPE = { technology: 'Technology', media: 'Media', people: 'People', capital: 'Capital', ip: 'Intellectual Property' }
export const PROJECT_TYPE = { personal: 'Personal Growth', business: 'Business Growth', ai: 'AI & Automation', product: 'Product Development', marketing: 'Marketing', asset: 'Asset Creation', experiment: 'Strategic Experiments' }
export const GOAL_STATUS = { active: 'Đang theo đuổi', done: 'Hoàn thành', dropped: 'Đã dừng' }
export const HORIZON = { month: 'Tháng', quarter: 'Quý', year: 'Năm' }
export const THINK_STATUS = { draft: 'Đang phân tích', done: 'Đã tổng hợp' }
export const RESULT = { success: 'Thành công', partial: 'Một phần', failure: 'Thất bại' }
export const CRITERIA = [
  { k: 'impact', label: 'Impact', vi: 'Tác động' }, { k: 'scalability', label: 'Scalability', vi: 'Mở rộng' }, { k: 'repeatability', label: 'Repeatability', vi: 'Lặp lại' },
  { k: 'compounding', label: 'Compounding', vi: 'Tích luỹ' }, { k: 'risk_control', label: 'Risk Control', vi: 'Kiểm soát rủi ro' }, { k: 'time_efficiency', label: 'Time Efficiency', vi: 'Hiệu quả thời gian' },
] as const

const tags: FieldSpec = { k: 'tags', label: 'Thẻ', t: 'tags' }
export type EntityTable = 'leverage_opportunities' | 'experiments' | 'projects' | 'assets' | 'decisions' | 'goals'
export const FIELDS: Record<EntityTable, FieldSpec[]> = {
  leverage_opportunities: [
    { k: 'title', label: 'Tên cơ hội', t: 'text', req: true },
    { k: 'description', label: 'Mô tả', t: 'area', hint: 'Ai được lợi, bằng cách nào, vì sao là lúc này?' },
    { k: 'leverage_type', label: 'Dạng đòn bẩy', t: 'select', opts: o(LEVERAGE_TYPE), half: true },
    { k: 'status', label: 'Trạng thái', t: 'select', opts: o(OPP_STATUS), half: true },
    ...CRITERIA.map((c): FieldSpec => ({ k: c.k, label: `${c.label} (${c.vi})`, t: 'range', term: c.label, half: true, group: 'Chấm điểm 1–10, 10 luôn là tốt nhất' })),
    { k: 'max_loss', label: 'Tổn thất tối đa', t: 'text', hint: 'Bằng số: tiền, giờ, uy tín.', term: 'Downside', group: 'Bước tiếp theo' },
    { k: 'next_step', label: 'Bước kiểm chứng tiếp theo', t: 'area' },
    { k: 'article_slug', label: 'Bài học liên quan', t: 'article' }, { k: 'thinking_session_id', label: 'Phiên phân tích liên quan', t: 'ref', ref: 'thinking_sessions' }, tags,
  ],
  experiments: [
    { k: 'title', label: 'Tên thử nghiệm', t: 'text', req: true },
    { k: 'hypothesis', label: 'Giả thuyết', t: 'area', hint: 'Tôi tin rằng [hành động] sẽ khiến [ai] [làm gì], vì [lý do].' },
    { k: 'method', label: 'Cách thực hiện', t: 'area' },
    { k: 'success_metric', label: 'Ngưỡng thành công', t: 'text', half: true }, { k: 'kill_criteria', label: 'Điều kiện dừng', t: 'text', term: 'Kill criteria', half: true },
    { k: 'start_on', label: 'Bắt đầu', t: 'date', half: true }, { k: 'end_on', label: 'Kết thúc', t: 'date', half: true },
    { k: 'budget', label: 'Ngân sách (₫)', t: 'num', min: 0, half: true }, { k: 'status', label: 'Trạng thái', t: 'select', opts: o(EXP_STATUS), half: true },
    { k: 'result', label: 'Kết quả thực tế', t: 'area', group: 'Kết quả và liên kết' }, { k: 'lesson', label: 'Bài học', t: 'area' },
    { k: 'article_slug', label: 'Bài học gốc', t: 'article' }, { k: 'opportunity_id', label: 'Cơ hội đòn bẩy', t: 'ref', ref: 'leverage_opportunities' }, tags,
  ],
  projects: [
    { k: 'title', label: 'Tên dự án', t: 'text', req: true },
    { k: 'project_type', label: 'Loại dự án', t: 'select', opts: o(PROJECT_TYPE), half: true }, { k: 'stage', label: 'Giai đoạn', t: 'select', opts: o(STAGES), half: true },
    { k: 'goal', label: 'Mục tiêu', t: 'area' }, { k: 'context', label: 'Bối cảnh', t: 'area' }, { k: 'problem', label: 'Vấn đề', t: 'area' },
    { k: 'value_created', label: 'Giá trị tạo ra', t: 'area' }, { k: 'target_customer', label: 'Khách hàng mục tiêu', t: 'text' },
    { k: 'leverage_used', label: 'Đòn bẩy sử dụng', t: 'multi', opts: o(LEVERAGE_TYPE) },
    { k: 'start_on', label: 'Bắt đầu', t: 'date', half: true }, { k: 'due_on', label: 'Hạn', t: 'date', half: true },
    { k: 'resources', label: 'Nguồn lực', t: 'area', group: 'Nguồn lực và rủi ro' },
    { k: 'cost', label: 'Chi phí (₫)', t: 'num', min: 0, half: true }, { k: 'expected_revenue', label: 'Doanh thu dự kiến (₫)', t: 'num', min: 0, half: true },
    { k: 'risks', label: 'Rủi ro', t: 'area' }, { k: 'kpi', label: 'KPI', t: 'area' },
    { k: 'actual_revenue', label: 'Doanh thu thực tế (₫)', t: 'num', min: 0, half: true, group: 'Kết quả và liên kết' },
    { k: 'results', label: 'Kết quả thực tế', t: 'area' }, { k: 'lessons', label: 'Lessons Learned', t: 'area' },
    { k: 'opportunity_id', label: 'Cơ hội đòn bẩy', t: 'ref', ref: 'leverage_opportunities' }, { k: 'experiment_id', label: 'Thử nghiệm nguồn', t: 'ref', ref: 'experiments' }, tags,
  ],
  assets: [
    { k: 'title', label: 'Tên tài sản', t: 'text', req: true },
    { k: 'asset_type', label: 'Nhóm', t: 'select', opts: o(ASSET_TYPE), half: true }, { k: 'status', label: 'Trạng thái', t: 'select', opts: o(ASSET_STATUS), half: true },
    { k: 'description', label: 'Mô tả', t: 'area' }, { k: 'use_value', label: 'Giá trị sử dụng', t: 'area', hint: 'Ai dùng, để làm gì, tiết kiệm hoặc tạo ra điều gì?' },
    { k: 'reusability', label: 'Khả năng tái sử dụng (1–10)', t: 'range', half: true }, { k: 'completeness', label: 'Mức hoàn thiện (%)', t: 'range', min: 0, max: 100, half: true },
    { k: 'usage_count', label: 'Số lần sử dụng', t: 'num', min: 0, half: true }, { k: 'economic_value', label: 'Giá trị kinh tế (₫)', t: 'num', half: true, hint: 'Chỉ điền khi đo lường được.' },
    { k: 'created_on', label: 'Ngày tạo', t: 'date', half: true }, { k: 'project_id', label: 'Dự án liên quan', t: 'ref', ref: 'projects', half: true },
    { k: 'url', label: 'Liên kết tới tài sản', t: 'text', hint: 'Địa chỉ tài liệu, thư mục hoặc trang web.' }, tags,
  ],
  decisions: [
    { k: 'title', label: 'Tên quyết định', t: 'text', req: true },
    { k: 'decision_type', label: 'Loại quyết định', t: 'select', opts: o(DECISION_TYPE), term: 'Type 1', half: true }, { k: 'reversibility', label: 'Mức đảo ngược (10 = dễ)', t: 'range', half: true },
    { k: 'goal', label: 'Mục tiêu', t: 'area' },
    { k: 'options', label: 'Các phương án', t: 'options', hint: 'Nên có ít nhất hai phương án thật, gồm cả "không làm gì".' },
    { k: 'evidence', label: 'Bằng chứng', t: 'area', hint: 'Dữ kiện kiểm chứng được, tách khỏi suy đoán.' }, { k: 'assumptions', label: 'Giả định', t: 'area' },
    { k: 'probability', label: 'Xác suất thành công (%)', t: 'num', min: 0, max: 100, hint: 'Bắt đầu từ tỷ lệ nền của những việc tương tự.' },
    { k: 'upside', label: 'Upside', t: 'area', term: 'Upside', half: true }, { k: 'downside', label: 'Downside', t: 'area', term: 'Downside', half: true },
    { k: 'opportunity_cost', label: 'Chi phí cơ hội', t: 'area' },
    { k: 'final_choice', label: 'Quyết định cuối cùng', t: 'text', group: 'Quyết định' }, { k: 'rationale', label: 'Lý do', t: 'area' },
    { k: 'decided_on', label: 'Ngày quyết định', t: 'date', half: true }, { k: 'review_on', label: 'Ngày đánh giá lại', t: 'date', half: true },
    { k: 'project_id', label: 'Dự án liên quan', t: 'ref', ref: 'projects', half: true }, { k: 'opportunity_id', label: 'Cơ hội liên quan', t: 'ref', ref: 'leverage_opportunities', half: true },
    { k: 'thinking_session_id', label: 'Phiên phân tích', t: 'ref', ref: 'thinking_sessions' }, tags,
  ],
  goals: [
    { k: 'title', label: 'Mục tiêu', t: 'text', req: true },
    { k: 'horizon', label: 'Khung thời gian', t: 'select', opts: o(HORIZON), half: true }, { k: 'period_key', label: 'Kỳ', t: 'text', hint: 'Ví dụ 2026-Q4, 2026-12 hoặc 2026.', half: true },
    { k: 'metric', label: 'Thước đo', t: 'text' }, { k: 'target', label: 'Mục tiêu (số)', t: 'num', half: true }, { k: 'current', label: 'Hiện tại (số)', t: 'num', half: true },
    { k: 'status', label: 'Trạng thái', t: 'select', opts: o(GOAL_STATUS) }, { k: 'notes', label: 'Ghi chú', t: 'area' }, tags,
  ],
}
export const NOUN: Record<EntityTable, string> = { leverage_opportunities: 'cơ hội', experiments: 'thử nghiệm', projects: 'dự án', assets: 'tài sản', decisions: 'quyết định', goals: 'mục tiêu' }

/** Đường dẫn, nhãn và nội dung tìm kiếm của mọi loại bản ghi – dùng chung cho Search, Thùng rác, liên kết. */
type Meta<T extends TableName> = { module: string; label: string; title: (r: Tables[T]) => string; href: (r: Tables[T]) => string; text: (r: Tables[T]) => unknown[] }
const m = <T extends TableName>(_: T, x: Meta<T>) => x as unknown as Meta<TableName>
export const ENTITIES = {
  knowledge_articles: m('knowledge_articles', { module: 'knowledge', label: 'Ghi chú tri thức', title: (r) => r.title, href: (r) => `/knowledge/${r.slug}`, text: (r) => [r.summary, r.sections.flatMap((s) => s.body), r.tags] }),
  thinking_sessions: m('thinking_sessions', { module: 'thinking', label: 'Phiên phân tích', title: (r) => r.title || r.problem || 'Phiên chưa đặt tên', href: (r) => `/thinking/${r.id}`, text: (r) => [r.problem, r.context, r.goal, r.assumptions, JSON.stringify(r.analysis), r.tags] }),
  decisions: m('decisions', { module: 'decisions', label: 'Quyết định', title: (r) => r.title, href: (r) => `/decisions/${r.id}`, text: (r) => [r.goal, r.evidence, r.assumptions, r.final_choice, r.rationale, r.tags] }),
  leverage_opportunities: m('leverage_opportunities', { module: 'leverage', label: 'Cơ hội đòn bẩy', title: (r) => r.title, href: (r) => `/leverage/${r.id}`, text: (r) => [r.description, r.next_step, r.max_loss, r.tags] }),
  experiments: m('experiments', { module: 'intelligence', label: 'Thử nghiệm', title: (r) => r.title, href: (r) => `/intelligence?exp=${r.id}`, text: (r) => [r.hypothesis, r.method, r.result, r.lesson, r.tags] }),
  projects: m('projects', { module: 'business', label: 'Dự án', title: (r) => r.title, href: (r) => `/business/${r.id}`, text: (r) => [r.goal, r.context, r.problem, r.value_created, r.risks, r.kpi, r.lessons, r.tags] }),
  assets: m('assets', { module: 'compounding', label: 'Tài sản', title: (r) => r.title, href: (r) => `/compounding?asset=${r.id}`, text: (r) => [r.description, r.use_value, r.tags] }),
  goals: m('goals', { module: 'business', label: 'Mục tiêu', title: (r) => r.title, href: () => '/business?tab=goals', text: (r) => [r.metric, r.notes, r.tags] }),
  weekly_reviews: m('weekly_reviews', { module: 'reviews', label: 'Weekly Review', title: (r) => `Weekly Review ${r.period_key}`, href: (r) => `/reviews/week/${r.period_start}`, text: (r) => [r.biggest_win, r.biggest_problem, r.bottleneck, r.wrong_assumptions, r.leverage_opportunity, r.new_assets, r.stop_doing, r.priorities] }),
  monthly_reviews: m('monthly_reviews', { module: 'reviews', label: 'Monthly Review', title: (r) => `Monthly Review ${r.period_key}`, href: (r) => `/reviews/month/${r.period_start}`, text: (r) => [r.highlights, r.adjustments, r.next_focus] }),
  quarterly_reviews: m('quarterly_reviews', { module: 'reviews', label: 'Quarterly Review', title: (r) => `Quarterly Review ${r.period_key}`, href: (r) => `/reviews/quarter/${r.period_start}`, text: (r) => [r.system_review, r.goal_review, r.asset_review, r.leverage_review, r.reallocation, r.priorities] }),
  annual_reviews: m('annual_reviews', { module: 'reviews', label: 'Annual Review', title: (r) => `Annual Review ${r.period_key}`, href: (r) => `/reviews/year/${r.period_start}`, text: (r) => [r.summary, r.capability_review, r.next_strategy, r.priorities] }),
} as const
export type SearchTable = keyof typeof ENTITIES
