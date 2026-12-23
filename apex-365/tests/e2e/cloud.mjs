/** Chạy qua cloud.sh. */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { fakeAnthropic } from './fake-anthropic.mjs'
import { fakeSupabase } from './fake-supabase.mjs'
let pw
try { pw = await import('playwright') } catch { pw = createRequire(process.execPath)('/opt/node22/lib/node_modules/playwright') }
const { chromium } = pw.default ?? pw
const URL = 'http://localhost:5197', ai = fakeAnthropic(5196), sb = fakeSupabase(5195)
const dev = spawn('npx', ['vite', '--port', '5197', '--strictPort'], { env: { ...process.env, VITE_SUPABASE_URL: 'http://127.0.0.1:5195', VITE_SUPABASE_ANON_KEY: 'anon', ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:5196', AI_COACH_ALLOWED_EMAILS: 'a@test.vn' }, stdio: 'ignore', detached: true })
for (let i = 0; i < 100; i++) { try { if ((await fetch(URL)).ok) break } catch { /* đang khởi động */ } await new Promise((r) => setTimeout(r, 200)) }
let passed = 0, failed = 0, last
const errors = []
const browser = await chromium.launch()
const person = async () => {
  const p = await (await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'vi-VN' })).newPage(); p.setDefaultTimeout(6000)
  p.on('pageerror', (e) => errors.push(e.message)); last = p; return p
}
const step = async (n, f) => { try { await f(); passed++; console.log(`✓ ${n}`) } catch (e) { failed++; console.log(`✗ ${n}\n    ${String(e.message).split('\n').slice(0, 5).join('\n    ')}`); await last?.screenshot({ path: `tests/e2e/shots/CLOUD-FAIL-${failed}.png` }).catch(() => {}) } }
const ok = (v, m) => { if (!v) throw new Error(m) }
const see = (p, t) => p.getByText(t).filter({ visible: true }).first().waitFor()
const signup = async (p, name, email) => {
  await p.goto(URL); await p.getByRole('button', { name: 'Tạo tài khoản mới' }).click(); await p.getByLabel('Họ và tên').fill(name); await p.getByLabel('Email').fill(email); await p.getByLabel('Mật khẩu').fill('mat-khau-dai'); await p.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click()
  await p.getByRole('button', { name: 'Vào APEX 365' }).click(); await see(p, 'Hôm nay cần làm'); await see(p, 'Đã lưu')
}
const goal = async (p, title, before = () => {}) => { await p.goto(`${URL}/decisions`); await p.getByRole('button', { name: 'Quyết định mới' }).first().waitFor(); before(); await p.getByRole('button', { name: 'Quyết định mới' }).first().click(); const d = p.locator('dialog[open]'); await d.locator('input').first().fill(title); await d.getByRole('button', { name: 'Tạo quyết định' }).click(); await see(p, title) }
const count = (t) => sb.psql(`select count(*) from public.decisions where title = :'t'`, { t })
const until = async (f, m) => { for (let i = 0; i < 75; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 200)) } throw new Error(m) }

const a = await person()
await step('Sai mật khẩu báo lỗi tiếng Việt', async () => { await a.goto(URL); await a.getByLabel('Email').fill('a@test.vn'); await a.getByLabel('Mật khẩu').fill('sai'); await a.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await see(a, 'Email hoặc mật khẩu chưa đúng.') })
await step('A đăng ký, ghi quyết định vào PostgreSQL', async () => { await signup(a, 'An', 'a@test.vn'); await goal(a, 'Bí mật của A'); await until(async () => (await count('Bí mật của A')) === '1', 'chưa có trong database') })
await step('B không thấy dữ liệu của A', async () => { const b = await person(); await signup(b, 'Bình', 'b@test.vn'); await b.goto(`${URL}/decisions`); await see(b, 'Quyết định mới'); await b.waitForTimeout(500); ok(!(await b.getByText('Bí mật của A').count()), 'lộ dữ liệu')
  await b.goto(`${URL}/coach`); await b.getByLabel('Câu hỏi').fill('Thử'); await b.getByRole('button', { name: 'Gửi', exact: true }).click(); await b.waitForTimeout(1200); ok(ai.seen.length === 0, 'email ngoài danh sách vẫn gọi được AI') })
last = a
await step('Đăng nhập thiết bị khác thấy lại dữ liệu, đọc bài hệ thống', async () => { const c = await person(); await c.goto(URL); await c.getByLabel('Email').fill('a@test.vn'); await c.getByLabel('Mật khẩu').fill('mat-khau-dai'); await c.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await see(c, /, An/); await c.goto(`${URL}/decisions`); await see(c, 'Bí mật của A'); await c.goto(`${URL}/knowledge`); await see(c, '/ 81 bài') })
last = a
await step('AI Coach nhận phiên đăng nhập của A', async () => { await a.goto(`${URL}/coach`); await a.getByLabel('Câu hỏi').fill('Phản biện'); await a.getByRole('button', { name: 'Gửi', exact: true }).click(); await see(a, 'Hỏi 5 khách trong 7 ngày.'); await until(async () => (await sb.psql('select count(*) from public.ai_messages m join auth.users u on u.id = m.user_id where email = $$a@test.vn$$')) === '2', 'hội thoại chưa lưu') })
await step('Máy chủ lỗi: giữ thay đổi, tự lưu lại khi có mạng', async () => { await goal(a, 'Ghi lúc mất mạng', () => { sb.state.offline = true }); await a.waitForTimeout(1500); ok((await count('Ghi lúc mất mạng')) === '0', 'giả lập sai'); sb.state.offline = false; await until(async () => (await count('Ghi lúc mất mạng')) === '1', 'mất dữ liệu') })
await step('Đăng xuất đưa về màn hình đăng nhập', async () => { await a.getByRole('button', { name: 'Đăng xuất' }).click(); await a.getByRole('heading', { name: 'Đăng nhập' }).waitFor(); ok(!(await a.getByText('Ghi lúc mất mạng').count()), 'còn dữ liệu') })
await step('Không có lỗi JavaScript', async () => ok(!errors.length, errors.join('; ')))
console.log(`\n${passed} đạt, ${failed} lỗi`)
await browser.close(); ai.close(); sb.close(); process.kill(-dev.pid)
process.exit(failed ? 1 : 0)
