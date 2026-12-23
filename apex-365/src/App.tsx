import { lazy, Suspense, useEffect, useState, Component, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { db, useSettings } from '@/data/store'
import { supabase, SupabaseRepository } from '@/data/supabase'
import { LocalRepository, LOCAL_USER } from '@/data/localRepository'
import { syncNotifications } from '@/data/notify'
import { setTimezone } from '@/lib/dates'
import { Button, Loading, Logo, Notice, Overlays } from '@/components/ui'
import { EditorHost } from '@/components/records'
import { Shell } from '@/components/Shell'
import { AuthScreen, NewPassword } from '@/modules/Auth'
import { Onboarding } from '@/modules/Onboarding'

const Overview = lazy(() => import('@/modules/Overview'))
const Knowledge = lazy(() => import('@/modules/Knowledge'))
const ArticlePage = lazy(() => import('@/modules/Article'))
const Thinking = lazy(() => import('@/modules/Thinking'))
const ThinkingSession = lazy(() => import('@/modules/ThinkingSession'))
const Intelligence = lazy(() => import('@/modules/Intelligence'))
const Decisions = lazy(() => import('@/modules/Decisions'))
const DecisionPage = lazy(() => import('@/modules/Decision'))
const Leverage = lazy(() => import('@/modules/Leverage'))
const OpportunityPage = lazy(() => import('@/modules/Opportunity'))
const Business = lazy(() => import('@/modules/Business'))
const ProjectPage = lazy(() => import('@/modules/Project'))
const Compounding = lazy(() => import('@/modules/Compounding'))
const Daily = lazy(() => import('@/modules/Daily'))
const Reviews = lazy(() => import('@/modules/Reviews'))
const Evolution = lazy(() => import('@/modules/Evolution'))
const Reports = lazy(() => import('@/modules/Reports'))
const Coach = lazy(() => import('@/modules/Coach'))
const Settings = lazy(() => import('@/modules/Settings'))

class Boundary extends Component<{ children: ReactNode; at: string }, { err: Error | null }> {
  state = { err: null as Error | null }
  static getDerivedStateFromError(err: Error) { return { err } }
  componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.err) this.setState({ err: null }) }
  render() {
    if (!this.state.err) return this.props.children
    return <Notice tone="error" action={<Button sm variant="outline" onClick={() => location.reload()}>Tải lại trang</Button>}>Màn hình này gặp lỗi: {this.state.err.message}. Dữ liệu đã nhập vẫn được giữ.</Notice>
  }
}

type Phase = 'boot' | 'auth' | 'recovery' | 'loading' | 'ready' | 'failed'
export function App() {
  const [phase, setPhase] = useState<Phase>('boot')
  const [session, setSession] = useState<Session | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const uid = supabase ? session?.user.id : LOCAL_USER

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setPhase('recovery')
      else if (!s) { db.reset(); setPhase('auth') }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!uid) return
    let live = true
    setPhase((p) => (p === 'recovery' ? p : 'loading'))
    ;(async () => {
      try {
        await db.init(supabase ? new SupabaseRepository(supabase) : new LocalRepository(), uid)
        if (!live) return
        if (!db.get('profiles', uid)) db.insert('profiles', { full_name: (session?.user.user_metadata?.full_name as string) ?? '' })
        if (!db.get('user_settings', uid)) db.insert('user_settings', {})
        setTimezone(db.rows('user_settings')[0].timezone)
        syncNotifications()
        setPhase((p) => (p === 'recovery' ? p : 'ready'))
      } catch (e) { if (live) { setError(e instanceof Error ? e.message : String(e)); setPhase('failed') } }
    })()
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, attempt])

  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') void db.flush(); else void db.refresh().then(() => db.userId && syncNotifications()).catch(() => {}) }
    const leave = (e: BeforeUnloadEvent) => { if (db.pending()) { void db.flush(); if (db.repo?.kind === 'supabase') e.preventDefault() } }
    const online = () => { if (db.save === 'error') void db.flush() }
    document.addEventListener('visibilitychange', hide); addEventListener('beforeunload', leave); addEventListener('online', online)
    return () => { document.removeEventListener('visibilitychange', hide); removeEventListener('beforeunload', leave); removeEventListener('online', online) }
  }, [])

  return (
    <>
      <Overlays />
      {phase === 'auth' ? <AuthScreen /> : phase === 'recovery' ? <NewPassword done={() => { setPhase('loading'); setAttempt((a) => a + 1) }} /> : phase === 'ready' ? <Main /> : (
        <div className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 p-6 text-center">
          <Logo />
          {phase === 'failed' ? <Notice tone="error" action={<Button sm variant="outline" onClick={() => setAttempt((a) => a + 1)}>Thử lại</Button>}>Không tải được dữ liệu: {error}</Notice> : <Loading label="Đang mở không gian làm việc…" />}
        </div>
      )}
    </>
  )
}

function Main() {
  const s = useSettings()
  const at = useLocation().pathname
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const theme = s?.theme ?? 'system'
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && mq.matches))
    localStorage.setItem('apex-theme', theme)
    apply(); mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [s?.theme])
  useEffect(() => { setTimezone(s?.timezone ?? '') }, [s?.timezone])
  useEffect(() => { window.scrollTo(0, 0) }, [at])
  if (!s) return <Loading />
  if (!s.onboarded) return <Onboarding />
  return (
    <>
      <EditorHost />
      <Shell>
        <Boundary at={at}>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/knowledge" element={<Knowledge />} />
              <Route path="/knowledge/:slug" element={<ArticlePage />} />
              <Route path="/thinking" element={<Thinking />} />
              <Route path="/thinking/:id" element={<ThinkingSession />} />
              <Route path="/intelligence" element={<Intelligence />} />
              <Route path="/decisions" element={<Decisions />} />
              <Route path="/decisions/:id" element={<DecisionPage />} />
              <Route path="/leverage" element={<Leverage />} />
              <Route path="/leverage/:id" element={<OpportunityPage />} />
              <Route path="/business" element={<Business />} />
              <Route path="/business/:id" element={<ProjectPage />} />
              <Route path="/compounding" element={<Compounding />} />
              <Route path="/daily" element={<Daily />} />
              <Route path="/daily/:date" element={<Daily />} />
              <Route path="/reviews" element={<Reviews />} />
              <Route path="/reviews/:kind" element={<Reviews />} />
              <Route path="/reviews/:kind/:date" element={<Reviews />} />
              <Route path="/evolution" element={<Evolution />} />
              <Route path="/evolution/:month" element={<Evolution />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/coach" element={<Coach />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Boundary>
      </Shell>
    </>
  )
}
