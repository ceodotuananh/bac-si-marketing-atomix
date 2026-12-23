import { createHash, timingSafeEqual } from 'node:crypto'
import Anthropic from '@anthropic-ai/sdk'
import { buildSystem, MODES } from './prompts.js'
import type { CoachMode } from '../src/data/types.js'

type Env = Record<string, string | undefined>
const MAX_MESSAGES = 40, MAX_CHARS = 200_000
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
const hash = (s: string) => createHash('sha256').update(s).digest()

/** Cách bảo vệ endpoint: phiên Supabase → mã truy cập → chỉ mở khi chạy dev → mặc định khoá. */
const authKind = (env: Env) => (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY ? 'supabase' : env.AI_COACH_ACCESS_CODE ? 'code' : env.APEX_DEV ? 'open' : 'blocked')

async function authorize(req: Request, env: Env): Promise<Response | null> {
  const kind = authKind(env)
  if (kind === 'open') return null
  if (kind === 'blocked') return json(403, { error: 'Máy chủ chưa đặt AI_COACH_ACCESS_CODE nên AI Coach đang khoá.' })
  if (kind === 'code') return timingSafeEqual(hash(req.headers.get('x-apex-code') ?? ''), hash(env.AI_COACH_ACCESS_CODE!)) ? null : json(401, { error: 'Mã truy cập AI Coach chưa đúng.', need: 'code' })
  const token = req.headers.get('authorization')
  if (!token) return json(401, { error: 'Hãy đăng nhập lại để dùng AI Coach.' })
  try {
    const r = await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/user`, { headers: { authorization: token, apikey: env.VITE_SUPABASE_ANON_KEY! }, signal: AbortSignal.timeout(8000) })
    if (!r.ok) return json(401, { error: 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.' })
    const allow = (env.AI_COACH_ALLOWED_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
    const user = (await r.json()) as { email?: string }
    if (allow.length && !allow.includes((user.email ?? '').toLowerCase())) return json(403, { error: 'Tài khoản này chưa được cấp quyền dùng AI Coach.' })
    return null
  } catch { return json(502, { error: 'Không xác thực được phiên đăng nhập. Hãy thử lại sau.' }) }
}

type Msg = { role: 'user' | 'assistant'; content: string }
function parse(b: unknown): { mode: CoachMode; messages: Msg[] } | string {
  const x = b as { mode?: unknown; messages?: unknown }
  if (typeof x?.mode !== 'string' || !Object.hasOwn(MODES, x.mode)) return 'Chế độ Coach không hợp lệ.'
  if (!Array.isArray(x.messages) || !x.messages.length || x.messages.length > MAX_MESSAGES) return 'Hội thoại trống hoặc quá dài. Hãy mở hội thoại mới.'
  const messages: Msg[] = []
  for (const m of x.messages as Msg[]) {
    if ((m?.role !== 'user' && m?.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim()) return 'Tin nhắn không hợp lệ.'
    messages.push({ role: m.role, content: m.content })
  }
  if (messages[0].role !== 'user' || messages.at(-1)!.role !== 'user') return 'Tin nhắn cuối phải là của người dùng.'
  if (messages.reduce((n, m) => n + m.content.length, 0) > MAX_CHARS) return 'Dữ liệu gửi quá lớn. Hãy bỏ bớt nguồn dữ liệu.'
  return { mode: x.mode as CoachMode, messages }
}
function explain(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'API key trên máy chủ không hợp lệ.'
  if (e instanceof Anthropic.RateLimitError) return 'Đã chạm giới hạn tần suất của API. Hãy thử lại sau ít phút.'
  if (e instanceof Anthropic.APIConnectionError) return 'Máy chủ không kết nối được tới Anthropic API.'
  if (e instanceof Anthropic.APIError) return `Anthropic API báo lỗi (${e.status ?? 'không rõ'}). Xem log máy chủ để biết chi tiết.`
  return 'AI Coach gặp lỗi không xác định.'
}

/** Trả NDJSON: {t:'thinking'} | {t:'text',v} | {t:'done',stop} | {t:'error',v}. */
export async function handleCoach(req: Request, env: Env): Promise<Response> {
  if (req.method === 'GET') return json(200, { configured: !!env.ANTHROPIC_API_KEY, auth: authKind(env) })
  if (req.method !== 'POST') return json(405, { error: 'Phương thức không được hỗ trợ.' })
  const denied = await authorize(req, env)
  if (denied) return denied
  if (!env.ANTHROPIC_API_KEY) return json(503, { error: 'Máy chủ chưa có ANTHROPIC_API_KEY.' })
  const p = parse(await req.json().catch(() => null))
  if (typeof p === 'string') return json(400, { error: p })

  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, ...(env.ANTHROPIC_BASE_URL && { baseURL: env.ANTHROPIC_BASE_URL }) })
  const stream = client.beta.messages.stream({
    model: env.ANTHROPIC_MODEL || 'claude-opus-5-6',
    max_tokens: 16000,
    thinking: { type: 'adaptive' },
    output_config: { effort: 'medium' },
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: buildSystem(p.mode),
    messages: p.messages,
  }, { signal: req.signal })

  const enc = new TextEncoder()
  return new Response(new ReadableStream({
    async start(c) {
      const send = (o: unknown) => { try { c.enqueue(enc.encode(JSON.stringify(o) + '\n')) } catch { /* người dùng đã đóng kết nối */ } }
      try {
        for await (const ev of stream) {
          if (ev.type === 'content_block_start' && ev.content_block.type === 'thinking') send({ t: 'thinking' })
          else if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') send({ t: 'text', v: ev.delta.text })
        }
        send({ t: 'done', stop: (await stream.finalMessage()).stop_reason })
      } catch (e) {
        if (!req.signal.aborted) { console.error('[AI Coach]', e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e); send({ t: 'error', v: explain(e) }) }
      }
      try { c.close() } catch { /* đã đóng */ }
    },
    cancel() { stream.abort() },
  }), { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } })
}
