// @vitest-environment node
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { handleCoach } from '../../server/coach'

/** Máy chủ giả nói đúng giao thức SSE của Messages API; không gọi ra Internet. */
let srv: Server, base = '', seen: { body: Record<string, unknown>; headers: Record<string, unknown> }, status = 200, stop = 'end_turn'
beforeAll(async () => {
  srv = createServer((req, res) => {
    let b = ''
    req.on('data', (c) => (b += c)).on('end', () => {
      if (req.url === '/auth/v1/user') { const ok = req.headers.authorization === 'Bearer good'; res.writeHead(ok ? 200 : 401, { 'content-type': 'application/json' }); return res.end(ok ? '{"email":"a@test"}' : '{}') }
      seen = { body: JSON.parse(b), headers: req.headers }
      if (status !== 200) { res.writeHead(status, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'bad key' } })) }
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      const ev = (type: string, d: object) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...d })}\n\n`)
      ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } })
      ev('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }); ev('content_block_stop', { index: 0 })
      ev('content_block_start', { index: 1, content_block: { type: 'text', text: '' } })
      ev('content_block_delta', { index: 1, delta: { type: 'text_delta', text: 'Xin ' } }); ev('content_block_delta', { index: 1, delta: { type: 'text_delta', text: 'chào' } })
      ev('content_block_stop', { index: 1 }); ev('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 2 } }); ev('message_stop', {}); res.end()
    })
  }).listen(0, '127.0.0.1')
  await new Promise((r) => srv.once('listening', r))
  base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`
})
afterAll(() => { srv.close() })
const post = (env: Record<string, string>, body: unknown = { mode: 'challenger', messages: [{ role: 'user', content: 'Chào' }] }, headers: Record<string, string> = {}) =>
  handleCoach(new Request('http://x/api/ai-coach', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers }), { ANTHROPIC_BASE_URL: base, ...env })
const lines = async (r: Response) => (await r.text()).trim().split('\n').map((l) => JSON.parse(l))
const DEV = { ANTHROPIC_API_KEY: 'k', APEX_DEV: '1' }

describe('AI Coach', () => {
  it('phát trực tiếp câu trả lời và gửi đúng system prompt', async () => {
    const r = await post(DEV)
    expect(await lines(r)).toEqual([{ t: 'thinking' }, { t: 'text', v: 'Xin ' }, { t: 'text', v: 'chào' }, { t: 'done', stop: 'end_turn' }])
    expect(seen.body.system).toContain('Bạn là APEX Intelligence – một cố vấn tư duy chiến lược và kiến trúc sư hệ thống.'); expect(seen.body.system).toContain('Decision Challenger')
    expect(seen.body).toMatchObject({ stream: true, thinking: { type: 'adaptive' }, fallbacks: 'default', messages: [{ role: 'user', content: 'Chào' }] })
    expect(seen.headers['anthropic-beta']).toContain('server-side-fallback-2026-07-01')
  })
  it('chuyển tiếp trạng thái từ chối', async () => { stop = 'refusal'; expect((await lines(await post(DEV))).at(-1)).toEqual({ t: 'done', stop: 'refusal' }); stop = 'end_turn' })
  it('báo lỗi key mà không lộ chi tiết', async () => { status = 401; const l = await lines(await post(DEV)); status = 200; expect(l).toEqual([{ t: 'error', v: 'API key trên máy chủ không hợp lệ.' }]) })
  it('khoá mặc định trên production', async () => {
    expect((await post({ ANTHROPIC_API_KEY: 'k' })).status).toBe(403)
    expect((await post({ ANTHROPIC_API_KEY: 'k', AI_COACH_ACCESS_CODE: 'bí mật' })).status).toBe(401)
    expect((await post({ ANTHROPIC_API_KEY: 'k', AI_COACH_ACCESS_CODE: 'abc' }, undefined, { 'x-apex-code': 'abc' })).status).toBe(200)
  })
  it('xác thực phiên Supabase và danh sách email', async () => {
    const sb = { ANTHROPIC_API_KEY: 'k', VITE_SUPABASE_URL: base, VITE_SUPABASE_ANON_KEY: 'anon', APEX_DEV: '1' }
    expect((await post(sb)).status).toBe(401); expect((await post(sb, undefined, { authorization: 'Bearer bad' })).status).toBe(401)
    expect((await post(sb, undefined, { authorization: 'Bearer good' })).status).toBe(200)
    expect((await post({ ...sb, AI_COACH_ALLOWED_EMAILS: 'b@test' }, undefined, { authorization: 'Bearer good' })).status).toBe(403)
  })
  it('từ chối dữ liệu sai', async () => {
    for (const b of ['hỏng', {}, { mode: 'toString', messages: [{ role: 'user', content: 'x' }] }, { mode: 'thinking', messages: [] }, { mode: 'thinking', messages: [{ role: 'system', content: 'x' }] }, { mode: 'thinking', messages: [{ role: 'user', content: 'x'.repeat(200_001) }] }]) expect((await post(DEV, b)).status).toBe(400)
    expect((await post({ APEX_DEV: '1' })).status).toBe(503)
  })
  it('GET không lộ key', async () => { const r = await handleCoach(new Request('http://x/'), DEV); expect(await r.json()).toEqual({ configured: true, auth: 'open' }) })
})
