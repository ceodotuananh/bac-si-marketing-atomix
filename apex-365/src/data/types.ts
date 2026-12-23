/** Tên trường trùng khớp với cột trong PostgreSQL để cùng một bản ghi dùng được cho cả IndexedDB lẫn Supabase. */
export interface Base {
  id: string
  user_id: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}
export interface Meta { tags: string[]; favorite: boolean; archived: boolean }

export interface Profile extends Base { full_name: string; role_title: string; company: string; vision: string }
export const AI_SOURCES = ['daily', 'thinking', 'knowledge', 'decisions', 'leverage', 'projects', 'assets', 'reviews'] as const
export type AiSource = (typeof AI_SOURCES)[number]
export interface UserSettings extends Base {
  theme: 'light' | 'dark' | 'system'
  timezone: string
  program_start_date: string | null
  widgets: { id: string; on: boolean }[]
  ai_permissions: Record<AiSource, boolean>
  onboarded: boolean
}
export interface KnowledgeCategory { id: string; name: string; description: string; position: number }
export type SectionKind = 'text' | 'steps' | 'bullets' | 'questions' | 'exercise' | 'example' | 'warning'
export interface Section { heading: string; kind: SectionKind; body: string | string[] }
export type Attribution = 'documented' | 'interpretation' | 'apex' | 'established' | 'personal'
export interface KnowledgeArticle extends Base, Meta {
  slug: string
  category_id: string
  group_name: string
  title: string
  subtitle: string
  summary: string
  attribution: Attribution
  source_note: string
  sections: Section[]
}
export interface ArticleProgress extends Base {
  article_slug: string
  status: 'reading' | 'read' | 'applied'
  favorite: boolean
  notes: string
  exercise_answer: string
  review_stage: number
  next_review_on: string | null
  last_read_on: string | null
}
export const BLOCKS = ['learn', 'think', 'design', 'execute', 'build', 'reflect'] as const
export type BlockId = (typeof BLOCKS)[number]
export interface BlockState { done: boolean; seconds: number; notes: string; checks: boolean[] }
export interface DailySession extends Base { session_date: string; blocks: Record<BlockId, BlockState>; article_slug: string | null }
export interface DailyTask extends Base { session_id: string; title: string; done: boolean; position: number }
export interface DailyReflection extends Base {
  session_id: string
  main_problem: string; assumption: string; possible_bias: string; principle: string; leverage_idea: string
  experiment_idea: string; action: string; asset_created: string; lesson: string; tomorrow_priority: string
}
export interface ThinkingSession extends Base, Meta {
  title: string; problem: string; context: string; goal: string; assumptions: string; constraints: string; data_available: string
  analysis: Record<string, unknown>
  status: 'draft' | 'done'
}
export interface DecisionOption { name: string; upside: string; downside: string }
export interface Decision extends Base, Meta {
  title: string; decision_type: 'type1' | 'type2'; goal: string; options: DecisionOption[]
  evidence: string; assumptions: string; probability: number | null; upside: string; downside: string
  opportunity_cost: string; reversibility: number | null; final_choice: string; rationale: string
  decided_on: string | null; review_on: string | null
  status: 'open' | 'decided' | 'reviewed'
  project_id: string | null; thinking_session_id: string | null; opportunity_id: string | null
}
export interface DecisionOutcome extends Base {
  decision_id: string; result: 'success' | 'partial' | 'failure'; actual_result: string; lesson: string
  info_quality: number; reasoning_quality: number; alternatives_quality: number; luck_factor: string; reviewed_on: string
}
export type OppStatus = 'idea' | 'evaluating' | 'testing' | 'validated' | 'scaling' | 'rejected'
export interface Opportunity extends Base, Meta {
  title: string; description: string; leverage_type: string
  impact: number; scalability: number; repeatability: number; compounding: number; risk_control: number; time_efficiency: number
  max_loss: string; next_step: string; status: OppStatus; article_slug: string | null; thinking_session_id: string | null
}
export interface Experiment extends Base, Meta {
  title: string; hypothesis: string; method: string; success_metric: string; kill_criteria: string; budget: number | null
  start_on: string | null; end_on: string | null; status: 'planned' | 'running' | 'success' | 'failed' | 'inconclusive'
  result: string; lesson: string; article_slug: string | null; opportunity_id: string | null
}
export type Stage = 'idea' | 'research' | 'testing' | 'validated' | 'building' | 'scaling' | 'completed'
export interface Project extends Base, Meta {
  title: string; project_type: string; stage: Stage; goal: string; context: string; problem: string; value_created: string
  target_customer: string; leverage_used: string[]; resources: string; cost: number | null; expected_revenue: number | null
  actual_revenue: number | null; risks: string; kpi: string; results: string; lessons: string
  start_on: string | null; due_on: string | null; opportunity_id: string | null; experiment_id: string | null
}
export interface ProjectTask extends Base { project_id: string; kind: 'milestone' | 'task'; title: string; done: boolean; due_on: string | null; done_on: string | null; position: number }
export type AssetType = 'knowledge' | 'system' | 'digital' | 'distribution' | 'economic'
export interface Asset extends Base, Meta {
  title: string; asset_type: AssetType; description: string; created_on: string; project_id: string | null
  use_value: string; reusability: number; completeness: number; usage_count: number; last_used_on: string | null
  economic_value: number | null; status: 'draft' | 'active' | 'needs_upgrade' | 'retired'; url: string
}
interface ReviewBase extends Base { period_key: string; period_start: string; completed: boolean }
export interface WeeklyReview extends ReviewBase {
  biggest_win: string; biggest_problem: string; bottleneck: string; wrong_assumptions: string; leverage_opportunity: string
  new_assets: string; stop_doing: string; priorities: string[]
}
export interface MonthlyReview extends ReviewBase {
  thinking_quality: number | null; decision_quality: number | null; leverage_capability: number | null; experiment_velocity: number | null
  asset_growth: number | null; system_independence: number | null; compounding_progress: number | null
  highlights: string; adjustments: string; next_focus: string
}
export interface QuarterlyReview extends ReviewBase {
  system_score: number | null; goal_score: number | null; asset_score: number | null; leverage_score: number | null
  system_review: string; goal_review: string; asset_review: string; leverage_review: string; reallocation: string; priorities: string[]
}
export interface AnnualReview extends ReviewBase {
  summary: string; capability_review: string; asset_review: string; decision_review: string; project_review: string; next_strategy: string; priorities: string[]
}
export interface Goal extends Base, Meta {
  title: string; horizon: 'month' | 'quarter' | 'year'; period_key: string; metric: string; target: number | null; current: number | null
  status: 'active' | 'done' | 'dropped'; notes: string; source_review: string | null
}
export interface Notification extends Base { key: string; title: string; body: string; link: string; read: boolean; due_on: string | null }
export type CoachMode = 'thinking' | 'strategic' | 'challenger' | 'leverage' | 'architect' | 'reflection' | 'weekly'
export interface AiConversation extends Base { title: string; mode: CoachMode }
export interface AiMessage extends Base { conversation_id: string; role: 'user' | 'assistant'; content: string; context_text: string; context_sources: string[] }
export interface ProgramProgress extends Base {
  month: number; milestones: boolean[]; notes: string; experiment_result: string; output_note: string; kpi_values: string[]; completed_on: string | null
}

export interface Tables {
  profiles: Profile; user_settings: UserSettings; knowledge_articles: KnowledgeArticle; article_progress: ArticleProgress
  daily_sessions: DailySession; daily_tasks: DailyTask; daily_reflections: DailyReflection
  thinking_sessions: ThinkingSession; decisions: Decision; decision_outcomes: DecisionOutcome
  leverage_opportunities: Opportunity; experiments: Experiment; projects: Project; project_tasks: ProjectTask; assets: Asset
  weekly_reviews: WeeklyReview; monthly_reviews: MonthlyReview; quarterly_reviews: QuarterlyReview; annual_reviews: AnnualReview
  goals: Goal; notifications: Notification; ai_conversations: AiConversation; ai_messages: AiMessage; program_progress: ProgramProgress
}
export type TableName = keyof Tables
/** Thứ tự cha → con: dùng khi khôi phục backup để không vi phạm khoá ngoại. */
export const TABLES: TableName[] = [
  'profiles', 'user_settings', 'knowledge_articles', 'article_progress', 'thinking_sessions', 'leverage_opportunities',
  'experiments', 'projects', 'project_tasks', 'decisions', 'decision_outcomes', 'assets', 'daily_sessions', 'daily_tasks', 'daily_reflections',
  'weekly_reviews', 'monthly_reviews', 'quarterly_reviews', 'annual_reviews', 'goals', 'notifications', 'ai_conversations', 'ai_messages', 'program_progress',
]
