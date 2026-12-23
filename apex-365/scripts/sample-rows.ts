/** In một dòng mẫu cho mỗi bảng, tạo bằng chính hàm của ứng dụng, để kiểm thử lược đồ khớp với TypeScript. */
import { make } from '../src/data/defaults'
import { TABLES, type TableName } from '../src/data/types'

const uid = process.argv[2]
const ids: Record<string, string> = {}
const extra: Partial<Record<TableName, () => object>> = {
  knowledge_articles: () => ({ slug: 'note-1', title: 'Ghi chú' }), article_progress: () => ({ article_slug: 'inversion' }),
  leverage_opportunities: () => ({ title: 'O', thinking_session_id: ids.thinking_sessions }), experiments: () => ({ title: 'E', opportunity_id: ids.leverage_opportunities }),
  projects: () => ({ title: 'P', leverage_used: ['media'], opportunity_id: ids.leverage_opportunities, experiment_id: ids.experiments }), project_tasks: () => ({ title: 'T', project_id: ids.projects, position: 1_999_999_999 }),
  decisions: () => ({ title: 'D', probability: 70, project_id: ids.projects, thinking_session_id: ids.thinking_sessions, opportunity_id: ids.leverage_opportunities, options: [{ name: 'A', upside: '', downside: '' }] }),
  decision_outcomes: () => ({ decision_id: ids.decisions }), assets: () => ({ title: 'A', project_id: ids.projects }), daily_tasks: () => ({ title: 'T', session_id: ids.daily_sessions }), daily_reflections: () => ({ session_id: ids.daily_sessions }),
  weekly_reviews: () => ({ period_key: '2026-W01' }), monthly_reviews: () => ({ period_key: '2026-01' }), quarterly_reviews: () => ({ period_key: '2026-Q1' }), annual_reviews: () => ({ period_key: '2026' }),
  goals: () => ({ title: 'G' }), notifications: () => ({ key: 'k', title: 'N' }), ai_messages: () => ({ conversation_id: ids.ai_conversations, content: 'x' }),
}
for (const t of TABLES) {
  const row = make(t, uid, (extra[t]?.() ?? {}) as never)
  ids[t] = row.id
  console.log(`${t}\t${JSON.stringify(row)}`)
}
