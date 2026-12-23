import { db } from './store'
import { stableId } from './defaults'
import { addDays, diffDays, fmtDate, monthOf, periodOf, shiftPeriod, today, weekday } from '@/lib/dates'

/** Sinh nhắc nhở từ dữ liệu thật. `key` ổn định nên mỗi nhắc nhở chỉ tạo một lần, đã đọc thì không hiện lại. */
export function syncNotifications() {
  const t = today()
  const want: { key: string; title: string; body: string; link: string; due_on: string | null }[] = []
  for (const d of db.rows('decisions')) if (d.status === 'decided' && d.review_on && d.review_on <= t && !d.archived)
    want.push({ key: `decision:${d.id}:${d.review_on}`, title: 'Đến hạn đánh giá quyết định', body: d.title, link: `/decisions/${d.id}`, due_on: d.review_on })
  for (const e of db.rows('experiments')) if (['planned', 'running'].includes(e.status) && e.end_on && e.end_on <= t && !e.archived)
    want.push({ key: `experiment:${e.id}:${e.end_on}`, title: 'Thử nghiệm đã hết thời gian', body: `${e.title}: dừng hay dồn lực?`, link: `/intelligence?exp=${e.id}`, due_on: e.end_on })
  const projects = new Map(db.rows('projects').filter((p) => p.stage !== 'completed' && !p.archived).map((p) => [p.id, p]))
  for (const k of db.rows('project_tasks')) if (!k.done && k.due_on && projects.has(k.project_id) && diffDays(k.due_on, t) <= 1)
    want.push({ key: `task:${k.id}:${k.due_on}`, title: `${k.kind === 'milestone' ? 'Milestone' : 'Task'} đến hạn ${fmtDate(k.due_on)}`, body: `${projects.get(k.project_id)!.title}: ${k.title}`, link: `/business/${k.project_id}`, due_on: k.due_on })
  for (const a of db.rows('article_progress')) if (a.next_review_on && a.next_review_on <= t)
    want.push({ key: `recall:${a.article_slug}:${a.next_review_on}`, title: 'Bài học đến lúc ôn lại', body: 'Nhắc lại ý chính trước khi mở bài.', link: '/intelligence?tab=recall', due_on: a.next_review_on })
  // Chỉ nhắc review khi người dùng đã có dữ liệu thực hành trong kỳ đó.
  const practiced = (a: string, b: string) => db.rows('daily_sessions').some((s) => s.session_date >= a && s.session_date <= b)
  const wk = periodOf('week', t), target = weekday(t) >= 6 ? wk : shiftPeriod('week', wk, -1)
  if (practiced(target.start, target.end) && !db.rows('weekly_reviews').some((r) => r.period_key === target.key && r.completed))
    want.push({ key: `weekly:${target.key}`, title: 'Weekly Review đang chờ', body: target.label, link: `/reviews/week/${target.start}`, due_on: target.end })
  const mo = periodOf('month', t), pm = diffDays(mo.end, t) <= 2 ? mo : shiftPeriod('month', mo, -1)
  if (practiced(pm.start, pm.end) && !db.rows('monthly_reviews').some((r) => r.period_key === pm.key && r.completed))
    want.push({ key: `monthly:${pm.key}`, title: 'Monthly Review đang chờ', body: pm.label, link: `/reviews/month/${pm.start}`, due_on: pm.end })

  const ids = new Set(want.map((w) => stableId(db.userId, 'notifications', w.key)))
  const have = db.all('notifications')
  for (const w of want) if (!have.some((n) => n.id === stableId(db.userId, 'notifications', w.key))) db.insert('notifications', w)
  // Việc đã xử lý thì gỡ nhắc nhở; nhắc nhở đã đọc quá 60 ngày thì dọn.
  for (const n of [...have]) if (!ids.has(n.id) && (!n.read || (n.due_on ?? monthOf(t)) < addDays(t, -60))) db.purge('notifications', n.id)
}
