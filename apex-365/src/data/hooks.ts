import { useMemo } from 'react'
import { ARTICLES, CATEGORIES, type Article } from '@/content'
import { db, useSettings, useTable } from './store'
import { programDay } from '@/content/program'
import { addDays, today } from '@/lib/dates'
import { REVIEW_GAPS } from '@/lib/metrics'
import type { ArticleProgress } from './types'

/** Nội dung đóng gói sẵn, được bản trong database (cùng slug) ghi đè, cộng ghi chú cá nhân. */
export function useArticles(): (Article & { id?: string; user_id?: string | null; archived?: boolean; favorite?: boolean })[] {
  const rows = useTable('knowledge_articles')
  return useMemo(() => {
    const sys = new Map(rows.filter((r) => !r.user_id).map((r) => [r.slug, r]))
    const base = new Set(ARTICLES.map((a) => a.slug))
    return [...ARTICLES.map((a) => sys.get(a.slug) ?? a), ...rows.filter((r) => r.user_id || !base.has(r.slug))]
  }, [rows])
}
export { CATEGORIES }
export const useProgress = () => {
  const rows = useTable('article_progress')
  return useMemo(() => new Map(rows.map((r) => [r.article_slug, r])), [rows])
}
export const saveProgress = (slug: string, patch: Partial<ArticleProgress>) => {
  const cur = db.rows('article_progress').find((r) => r.article_slug === slug)
  if (cur) db.update('article_progress', cur.id, patch)
  else db.insert('article_progress', { article_slug: slug, last_read_on: today(), ...patch })
}
/** Bài đã áp dụng thì giữ nguyên trạng thái, chỉ đặt lại lịch ôn. */
export const markRead = (slug: string) => saveProgress(slug, { status: db.rows('article_progress').find((r) => r.article_slug === slug)?.status === 'applied' ? 'applied' : 'read', last_read_on: today(), review_stage: 0, next_review_on: addDays(today(), REVIEW_GAPS[0]) })
/** Nhớ tốt → giãn khoảng lặp; chưa nhớ → quay về mốc đầu. */
export const recall = (p: ArticleProgress, ok: boolean) => {
  const stage = ok ? p.review_stage + 1 : 0
  db.update('article_progress', p.id, { review_stage: stage, last_read_on: today(), next_review_on: stage >= REVIEW_GAPS.length ? null : addDays(today(), REVIEW_GAPS[stage]) })
}
export const useProgram = (iso = today()) => { const s = useSettings(); return s?.program_start_date ? programDay(s.program_start_date, iso) : null }
export const useDay = (iso: string) => {
  const session = useTable('daily_sessions').find((s) => s.session_date === iso)
  const reflection = useTable('daily_reflections').find((r) => r.session_id === session?.id)
  const all = useTable('daily_tasks')
  const tasks = useMemo(() => all.filter((t) => t.session_id === session?.id).sort((a, b) => a.position - b.position), [all, session?.id])
  return { session, reflection, tasks }
}
export const ensureSession = (iso: string, articleSlug: string | null) =>
  db.rows('daily_sessions').find((s) => s.session_date === iso) ?? db.insert('daily_sessions', { session_date: iso, article_slug: articleSlug })
