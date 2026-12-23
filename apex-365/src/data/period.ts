import { useTable } from './store'
import { blockSeconds, experimentDone, isPractice, periodCompletion, processQuality, sessionSeconds } from '@/lib/metrics'
import { avg } from '@/lib/utils'
import { dayOfTs, today } from '@/lib/dates'
import { useSettings } from './store'

/** Số liệu thật của một khoảng ngày, dùng chung cho Review và Report. */
export function usePeriodStats(start: string, end: string) {
  const inR = (d?: string | null) => !!d && d >= start && d <= end
  const settings = useSettings()
  const allSessions = useTable('daily_sessions')
  const sessions = allSessions.filter((s) => inR(s.session_date))
  const by = new Map(sessions.map((s) => [s.id, s]))
  const reflections = useTable('daily_reflections').filter((r) => by.has(r.session_id)).map((r) => ({ ...r, date: by.get(r.session_id)!.session_date })).sort((a, b) => a.date.localeCompare(b.date))
  const outs = useTable('decision_outcomes'), outBy = new Map(outs.map((o) => [o.decision_id, o]))
  const decisions = useTable('decisions').filter((d) => inR(d.decided_on ?? dayOfTs(d.created_at)))
  const outcomes = outs.filter((o) => inR(o.reviewed_on))
  const experiments = useTable('experiments').filter((e) => experimentDone(e) && inR(e.end_on ?? dayOfTs(e.updated_at)))
  const opportunities = useTable('leverage_opportunities').filter((o) => inR(dayOfTs(o.created_at)))
  const assets = useTable('assets').filter((a) => inR(a.created_on))
  const tasks = useTable('project_tasks').filter((t) => t.done && inR(t.done_on))
  const thinking = useTable('thinking_sessions').filter((t) => inR(dayOfTs(t.created_at)))
  const projects = useTable('projects')
  return {
    sessions, reflections, decisions, outcomes, experiments, opportunities, assets, tasks, thinking, projects,
    practiceDays: sessions.filter(isPractice).length,
    seconds: sessions.reduce((n, s) => n + sessionSeconds(s), 0),
    byBlock: blockSeconds(sessions),
    completion: periodCompletion(allSessions, start, end, today(), settings?.program_start_date),
    processAvg: avg(decisions.map((d) => processQuality(d, outBy.get(d.id)))),
  }
}
export type PeriodStats = ReturnType<typeof usePeriodStats>
