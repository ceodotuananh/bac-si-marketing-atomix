/** Kiểm thử đầu-cuối ở chế độ Local. Cần Playwright (npx playwright install chromium nếu chưa có). Chạy: npm run test:e2e */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import { fakeAnthropic } from './fake-anthropic.mjs'

let pw
try { pw = await import('playwright') } catch { pw = createRequire(process.execPath)('/opt/node22/lib/node_modules/playwright') }
const { chromium } = pw.default ?? pw
const PORT = 5199, URL = `http://localhost:${PORT}`, SHOTS = 'tests/e2e/shots'
mkdirSync(SHOTS, { recursive: true })
const ai = fakeAnthropic(5198)
const dev = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { env: { ...process.env, VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '', AI_COACH_ACCESS_CODE: '', ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:5198' }, stdio: 'pipe', detached: true })
const T0 = Date.now()
let failed = 0, passed = 0
const errors = []
const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} mong đợi ${JSON.stringify(b)}, nhận ${JSON.stringify(a)}`) }
const ok = (v, m) => { if (!v) throw new Error(m) }
for (let i = 0; i < 100; i++) { try { if ((await fetch(URL)).ok) break } catch { /* đang khởi động */ } await new Promise((r) => setTimeout(r, 200)) }

const browser = await chromium.launch()
async function open() {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, locale: 'vi-VN', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] })
  ctx.setDefaultTimeout(4000)
  const page = await ctx.newPage()
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${page.url()} ${m.text()}`) })
  page.on('pageerror', (e) => errors.push(`${page.url()} ${e.message}`))
  const go = async (p) => { await page.getByText('Đang lưu').waitFor({ state: 'hidden' }); await page.goto(URL + p); await page.locator('h1').first().waitFor() }
  const btn = (name, exact = false) => page.getByRole('button', { name, exact })
  const dlg = () => page.locator('dialog[open]')
  const saved = async () => { await page.waitForTimeout(700) }
  const see = (t) => page.getByText(t).filter({ visible: true }).first().waitFor()
  const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png`, fullPage: true })
  const download = async (act) => { const [d] = await Promise.all([page.waitForEvent('download'), act()]); return { name: d.suggestedFilename(), text: readFileSync(await d.path(), 'utf8') } }

  const step = async (name, f) => { try { await f(); passed++; console.log(`✓ ${name}`) } catch (e) { failed++; console.log(`✗ ${name}\n    ${String(e.message ?? e).split('\n').slice(0, 6).join('\n    ')}`); await page.screenshot({ path: `${SHOTS}/FAIL-${failed}.png` }).catch(() => {}); await page.keyboard.press('Escape').catch(() => {}) } }
  return { ctx, page, go, btn, dlg, saved, see, shot, download, step }
}
/** Hai luồng độc lập, mỗi luồng một trình duyệt riêng dữ liệu, chạy song song. */
async function chain() {
  const { ctx, page, go, btn, dlg, saved, see, shot, download, step } = await open()
  await step('Onboarding', async () => { await page.goto(URL); await page.getByLabel('Tên của bạn').fill('Minh'); await shot('00-onboarding'); await btn('Vào APEX 365').click(); await see('Hôm nay cần làm') })
  await step('Daily: checklist, ghi chú, hoàn thành, journal, đọc lại sau khi tải trang', async () => {
    await go('/daily')
    await page.getByLabel('Đọc bài học được gợi ý').check()
    await page.getByLabel('Ghi chú LEARN').fill('Ý chính đầu tiên')
    await btn('Bật đồng hồ 10 phút').click(); await page.waitForTimeout(2200); await btn(/Tạm dừng/).click()
    await btn('Xong phần này').click()
    await page.getByLabel('Việc mới').fill('Gọi 3 khách hàng'); await page.keyboard.press('Enter'); await see('Gọi 3 khách hàng')
    await shot('02-daily')
    await page.getByRole('tab', { name: 'Daily Journal' }).click()
    await page.getByLabel(/Vấn đề quan trọng nhất/).fill('Chi phí thu hút khách tăng')
    await page.getByLabel(/5. Cơ hội đòn bẩy/).fill('Bộ mẫu quảng cáo dùng lại. Mỗi tháng tiết kiệm 10 giờ')
    await page.getByLabel(/10. Ưu tiên ngày mai/).fill('Phỏng vấn khách cũ')
    await saved(); await page.reload(); await see('1/6 phần')
    await page.getByRole('button', { name: /LEARN/ }).click(); eq(await page.getByLabel('Ghi chú LEARN').inputValue(), 'Ý chính đầu tiên'); await see(/00:0[2-4]/)
    await page.getByRole('tab', { name: 'Daily Journal' }).click(); eq(await page.getByLabel(/Vấn đề quan trọng nhất/).inputValue(), 'Chi phí thu hút khách tăng')
  })
  await step('Journal → cơ hội đòn bẩy', async () => { await btn('Đưa vào Radar').click(); eq(await dlg().getByLabel('Tên cơ hội').inputValue().catch(() => dlg().locator('input').first().inputValue()), 'Bộ mẫu quảng cáo dùng lại'); await btn('Tạo cơ hội').click(); await see('Đã tạo cơ hội.') })
  await step('Leverage: chấm điểm, công thức L, radar', async () => {
    await go('/leverage'); await page.getByRole('link', { name: 'Bộ mẫu quảng cáo dùng lại', exact: true }).first().click()
    for (const [k, v] of [['Impact', 8], ['Scalability', 9], ['Repeatability', 9], ['Compounding', 7], ['Risk Control', 9], ['Time Efficiency', 3]]) await page.getByLabel(new RegExp(`^${k} \\(`)).fill(String(v))
    await see('L = 283,5') // 8*9*9*7 / (2*8)
    await see('không phải xác suất thành công'); await see(/Tốn thời gian/); await shot('06-opportunity')
  })
  await step('Cơ hội → thử nghiệm → dự án', async () => {
    await btn('Tạo thử nghiệm').first().click(); await dlg().getByRole('button', { name: 'Tạo thử nghiệm' }).click(); await see('Đã tạo thử nghiệm.'); eq(await page.getByLabel('Trạng thái', { exact: true }).inputValue(), 'testing')
    await btn('Tạo dự án').click(); await dlg().getByRole('button', { name: 'Tạo dự án' }).click(); await page.waitForURL(/business\/.+/)
  })
  await step('Dự án: milestone, task, bài học, chuyển giai đoạn, tạo tài sản', async () => {
    await page.getByLabel('Thêm vào Milestones').fill('Xong 10 mẫu'); await page.getByLabel('Thêm vào Milestones').press('Enter'); await page.getByRole('checkbox', { name: 'Xong 10 mẫu' }).check()
    await page.getByLabel('Thêm vào Việc cần làm').fill('Gom mẫu cũ'); await page.getByLabel('Thêm vào Việc cần làm').press('Enter')
    await see('1/2 hạng mục hoàn thành'); await page.getByLabel('Lessons Learned').fill('Bắt đầu nhỏ hơn')
    await page.getByLabel('Giai đoạn', { exact: true }).selectOption('building'); await shot('08-project')
    await btn('Lưu tài sản').click(); await dlg().locator('input').first().fill('Bộ 10 mẫu quảng cáo'); await dlg().getByRole('button', { name: 'Tạo tài sản' }).click(); await see('Bộ 10 mẫu quảng cáo')
  })
  await step('Kanban kéo thả', async () => {
    await go('/business'); const card = page.locator('article', { hasText: 'Bộ mẫu quảng cáo' }); await card.dragTo(page.getByRole('region', { name: 'Scaling' }), { sourcePosition: { x: 60, y: 45 } }); await saved()
    eq(await card.locator('select').inputValue(), 'scaling'); await shot('07-business')
  })
  await step('Tài sản: ghi lượt dùng, CSV', async () => {
    await go('/compounding'); await btn('Ghi 1 lần dùng').click(); await see(/đã dùng 1 lần/); await shot('09-compounding')
    const f = await download(() => btn('CSV', true).click()); ok(f.text.includes('Bộ 10 mẫu quảng cáo') && f.text.startsWith('\ufeff'), 'CSV thiếu dữ liệu')
  })
  await step('Lưu trữ, thùng rác, hoàn tác', async () => {
    await go('/compounding'); await btn('Lưu trữ', true).first().click(); await see('Chưa có tài sản'); await btn('Lọc thêm').click(); await btn('Đã lưu trữ', true).click(); await see('Bộ 10 mẫu quảng cáo'); await btn('Bỏ lưu trữ').click()
    await go('/compounding'); await btn('Xoá', true).first().click(); await go('/settings'); await see('Thùng rác (1)'); await btn('Khôi phục', true).click(); await see('Thùng rác (0)')
  })
  await step('Responsive 390px, sáng và tối: không tràn ngang', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    const paths = ['/', '/knowledge', '/knowledge/inversion-thinking', '/thinking', '/intelligence', '/decisions', '/leverage', '/business', '/compounding', '/daily', '/reviews', '/evolution', '/evolution/1', '/reports', '/coach', '/settings'], bad = []
    await Promise.all([0, 1, 2, 3].map(async (k) => {
      const pg = await ctx.newPage(); await pg.setViewportSize({ width: 390, height: 844 }); pg.on('pageerror', (e) => errors.push(e.message))
      for (const p of paths.filter((_, i) => i % 4 === k)) { await pg.goto(URL + p); await pg.locator('h1').first().waitFor(); await pg.waitForTimeout(250); const w = await pg.evaluate(() => document.documentElement.scrollWidth); if (w > 391) bad.push(`${p}: ${w}`); await pg.screenshot({ path: `${SHOTS}/m${p.replace(/\//g, '-')}.png`, fullPage: true }) }
      await pg.close()
    }))
    eq(bad, [])
    await page.getByRole('button', { name: 'Tất cả' }).click(); await dlg().getByRole('link', { name: /Leverage Radar/ }).click(); await page.waitForURL(/leverage/)
  })
  await step('Dark mode', async () => { await go('/settings'); await page.getByLabel('Giao diện').selectOption('dark'); await saved(); ok(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'dark'); await page.setViewportSize({ width: 1366, height: 860 }); for (const p of ['/', '/leverage', '/daily', '/reports']) { await go(p); await page.waitForTimeout(250); await shot(`dark${p.replace(/\//g, '-')}`) } })
  void ctx
}
async function review() {
  const { ctx, page, go, btn, dlg, saved, see, shot, download, step } = await open()
  await step('Onboarding', async () => { await page.goto(URL); await page.getByLabel('Tên của bạn').fill('Minh'); await btn('Vào APEX 365').click(); await see('Hôm nay cần làm'); await page.getByRole('checkbox', { name: /LEARN/ }).check() })
  await step('Quyết định: tạo, sửa, đánh giá, điểm không theo kết quả', async () => {
    await go('/decisions'); await btn('Quyết định mới').first().click()
    await dlg().locator('input').first().fill('Tăng ngân sách kênh A'); await dlg().getByLabel(/Mục tiêu/).first().fill('Tăng 20% khách mới'); await shot('05a-editor')
    await dlg().getByRole('button', { name: 'Tạo quyết định' }).click(); await page.getByRole('link', { name: 'Tăng ngân sách kênh A' }).click()
    await btn('Chốt quyết định').click(); await dlg().getByLabel(/Xác suất/).fill('70'); await dlg().getByLabel(/Quyết định cuối cùng/).fill('Tăng thử 15%'); await dlg().getByRole('button', { name: 'Lưu thay đổi' }).click()
    await see('Đã quyết định'); await btn('Đánh giá lại').click(); await see('Chấm quy trình trước'); await btn('Tiếp tục').click(); await dlg().getByLabel('Kết quả', { exact: true }).selectOption('failure'); await dlg().getByLabel('Bài học').fill('Đo sớm hơn'); await btn('Lưu đánh giá').click()
    await see('70% thành công'); await shot('05-decision'); await saved(); await page.reload(); await see('Đo sớm hơn'); await go('/decisions'); await shot('05b-decisions')
  })
  await step('Thinking OS: mô tả, 10 lăng kính, tổng hợp → quyết định', async () => {
    await go('/thinking'); await btn('Phiên phân tích mới').first().click(); await page.getByLabel('Tên phiên').fill('Khách mới không quay lại'); await page.getByLabel('Vấn đề', { exact: true }).fill('Vì sao?'); await page.getByLabel('Mục tiêu').fill('Tăng tỷ lệ quay lại')
    const nav = (n) => page.getByRole('navigation', { name: 'Lăng kính' }).getByRole('button', { name: n }).click()
    await nav('First Principles'); await btn('Thêm phát biểu').click(); await page.getByLabel('Phát biểu', { exact: true }).fill('Khách rời đi vì giá'); await see(/1 giả định/)
    await nav('Second-order'); await page.getByLabel(/cấp 2/).first().fill('Khách chờ giảm giá')
    await nav('Inversion'); await btn('Thêm nguyên nhân thất bại').click(); await page.getByLabel('Nguyên nhân', { exact: true }).fill('Không ai theo dõi'); await see(/chưa có cách chặn/)
    await nav('Systems'); await page.getByLabel('Điểm nghẽn').fill('Chăm sóc sau bán')
    await nav('Probabilistic'); await btn('Dùng mẫu 3 kịch bản').click(); const v = page.getByLabel('Giá trị', { exact: true }); await v.nth(0).fill('-100'); await v.nth(1).fill('100'); await v.nth(2).fill('300'); await see('120 ₫'); await shot('03-thinking-prob')
    await nav('Opportunity'); await page.getByLabel(/Tôi chọn/).fill('Chọn giữ chân, bỏ mở rộng')
    await nav('Pareto'); for (const [i, n, s] of [[0, 'Giao hàng', 80], [1, 'Giá', 20]]) { await btn('Thêm yếu tố').click(); await page.getByLabel('Yếu tố', { exact: true }).nth(i).fill(n); await page.getByLabel('Mức đóng góp').nth(i).fill(String(s)) } await see(/1 trong 2 yếu tố/)
    await nav('Meta-cognition'); await page.getByLabel(/Confirmation Bias/).check(); await nav('Long-term'); await page.getByLabel('Sau 10 năm').fill('Tệp khách trung thành')
    await nav('Synthesis'); await see('Chăm sóc sau bán'); await page.getByLabel('Kết luận trong 3 câu').fill('Sửa khâu sau bán'); await shot('03-thinking-synthesis')
    await btn('Tạo quyết định').click(); eq(await dlg().getByLabel(/Lý do/).inputValue(), 'Sửa khâu sau bán'); await dlg().getByRole('button', { name: 'Tạo quyết định' }).click(); await btn('Hoàn tất phân tích').click(); await saved()
    await go('/thinking'); await see('10/10 lăng kính')
  })
  await step('Knowledge: tìm không dấu, đọc, bài tập, tạo thử nghiệm, ghi chú', async () => {
    await go('/knowledge'); await see('/ 81 bài'); await shot('01-knowledge'); await page.getByLabel('Tìm bài').fill('dao nguoc'); await page.getByRole('link', { name: /Inversion Thinking/ }).first().click()
    await page.getByLabel('Bài làm của tôi').fill('Danh sách thất bại của tôi'); await btn('Hoàn thành bài tập').click(); await btn('Đánh dấu đã đọc').click(); await see(/Ôn lại ngày/); await shot('01-article')
    await btn('Tạo thử nghiệm').click(); eq(await dlg().locator('input').first().inputValue(), 'Thử nghiệm: Inversion Thinking'); await dlg().getByRole('button', { name: 'Tạo thử nghiệm' }).click()
    await go('/knowledge?cat=personal'); await btn('Viết ghi chú').first().click(); await dlg().getByLabel('Tên ghi chú *').fill('Ghi chú riêng'); await dlg().getByLabel('Ý chính').fill('Nội dung'); await btn('Lưu ghi chú').click(); await page.waitForURL(/note-/); await saved()
  })
  await step('Intelligence: thử nghiệm và ghi chép', async () => { await go('/intelligence'); await see('Thử nghiệm: Inversion Thinking'); await shot('04-intelligence'); await page.getByRole('tab', { name: 'Ghi chép' }).click(); await see('Danh sách thất bại của tôi') })
  await step('Weekly, Monthly, Quarterly, Annual Review', async () => {
    await go('/reviews'); for (const k of ['week', 'month', 'quarter', 'year']) {
      await go('/reviews'); await page.locator(`a[href*="/reviews/${k}/"]`).first().click(); await btn('Hoàn tất').waitFor()
      if (k === 'month') { for (const l of ['Thinking Quality', 'Decision Quality', 'Leverage Capability', 'Experiment Velocity', 'Asset Growth', 'System Independence', 'Compounding Progress']) await page.getByRole('slider', { name: l }).fill('7'); await see(/Dữ liệu gợi ý/) } else { await page.locator('main textarea').first().fill(`Nội dung ${k}`); await page.getByLabel('Ưu tiên 1').fill(`Ưu tiên ${k}`) }
      if (k === 'quarter') { await btn(/Chuyển thành mục tiêu/).click(); await see(/Đã tạo 1 mục tiêu/) }
      await btn('Hoàn tất').click(); await saved(); await shot(`10-review-${k}`); await page.reload(); await btn('Mở lại').waitFor()
    }
    await go('/reviews'); await shot('10-reviews'); await go('/business?tab=goals'); await see('Ưu tiên quarter')
  })
  await step('Evolution: tháng 1, mốc tuần, KPI', async () => { await go('/evolution'); await shot('11-evolution'); await page.getByRole('link', { name: /Meta-cognition/ }).click(); await page.getByLabel(/Mốc tuần 1/).check(); await page.getByLabel('Số ngày thực hành').fill('20'); await saved(); await page.reload(); ok(await page.getByLabel(/Mốc tuần 1/).isChecked(), 'mốc chưa lưu'); eq(await page.getByLabel('Số ngày thực hành').inputValue(), '20'); await shot('11-month') })
  await step('Overview lấy số liệu thật, tuỳ chỉnh widget', async () => {
    await go('/'); await see('Ưu tiên week'); await see('Tăng ngân sách kênh A'); await shot('00-overview')
    await btn('Tuỳ chỉnh').click(); await dlg().getByRole('checkbox', { name: 'Recent Decisions' }).uncheck(); await btn('Xong', true).click(); await saved(); await page.reload(); await see('Weekly Priority'); eq(await page.getByRole('heading', { name: 'Recent Decisions' }).count(), 0)
  })
  await step('Reports: lọc, CSV', async () => { await go('/reports'); await page.waitForTimeout(400); await shot('12-reports'); await btn('Dự án & mục tiêu').click(); eq(await page.getByText('Dự án theo giai đoạn').count(), 0); await btn('Xuất CSV').click(); const f = await download(() => btn('Tải CSV Quyết định', true).click()); ok(f.text.includes('Tăng ngân sách kênh A'), 'CSV'); await page.keyboard.press('Escape') })
  await step('Tìm kiếm toàn cục', async () => { await page.keyboard.press('Control+k'); await page.getByLabel('Từ khoá').fill('ngan sach'); await dlg().getByRole('button', { name: /Tăng ngân sách kênh A/ }).click(); await page.waitForURL(/decisions\/.+/) })
  await step('AI Coach: quyền, xem trước, trả lời trực tiếp, chỉ gửi nguồn đã chọn', async () => {
    await go('/coach'); await see('Bạn chưa cho phép nguồn nào'); await go('/compounding'); await btn('Tài sản mới').first().click(); await dlg().locator('input').first().fill('Bộ 10 mẫu quảng cáo'); await dlg().getByRole('button', { name: 'Tạo tài sản' }).click(); await saved(); await go('/settings#ai'); await page.getByLabel(/Decision Journal/).check(); await page.getByLabel(/^Assets/).check(); await saved()
    await go('/coach'); await btn(/Decision Challenger/).click(); await page.getByLabel('Câu hỏi').fill('Phản biện giúp tôi'); await btn('Decision Journal').click(); await btn('Xem trước rồi gửi').click()
    const prev = await dlg().getByLabel('Dữ liệu đính kèm').inputValue(); ok(prev.includes('Tăng ngân sách kênh A') && !prev.includes('Bộ 10 mẫu'), 'phạm vi dữ liệu sai'); await shot('13-coach-preview')
    await btn('Gửi dữ liệu này').click(); await see('Hỏi 5 khách trong 7 ngày.'); await shot('13-coach')
    const sent = ai.seen.at(-1); ok(sent.messages[0].content.includes(prev.trim()) && sent.system.includes('Decision Challenger') && !JSON.stringify(sent).includes('"Minh"'), 'payload khác bản xem trước')
    await page.getByLabel('Câu hỏi').fill('Tiếp đi'); await btn('Gửi', true).click(); await page.waitForTimeout(800); eq(ai.seen.at(-1).messages.length, 3); await page.reload(); await see('Hỏi 5 khách trong 7 ngày.')
  })
  let backup
  await step('Sao lưu JSON → xoá sạch → khôi phục', async () => {
    await go('/settings'); await shot('14-settings'); backup = await download(() => btn('Tải bản sao lưu JSON').click())
    await btn('Xoá toàn bộ dữ liệu').click(); await download(() => btn('Xoá vĩnh viễn', true).click()); await page.getByLabel('Tên của bạn').waitFor(); await btn('Vào APEX 365').click(); await see('Hôm nay cần làm')
    await go('/settings'); await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from('{"x":1}') }); await see('Tệp không phải bản sao lưu')
    await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(backup.text) }); await btn('Gộp vào dữ liệu hiện tại').click(); await see(/Đã khôi phục/); await saved()
    await go('/decisions'); await see('Tăng ngân sách kênh A'); await go('/'); await see(/, Minh/)
  })
  await step('Quay lại sau 5 ngày nghỉ: đề nghị tiếp tục, không phạt', async () => {
    const j = JSON.parse(backup.text), d = (n) => new Date(Date.now() - n * 864e5 + 7 * 36e5).toISOString().slice(0, 10)
    j.tables.daily_sessions[0].session_date = d(5); j.tables.user_settings[0].program_start_date = d(8)
    await go('/settings'); await page.locator('input[type=file]').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(j)) }); await btn('Thay toàn bộ', true).first().click(); await download(() => dlg().getByRole('button', { name: 'Thay toàn bộ' }).click()); await saved()
    await go('/daily'); await see(/Chào mừng bạn quay lại sau 4 ngày/); await see('ngày 9/365'); await btn('Học tiếp từ chỗ đã dừng').click(); await see('ngày 5/365')
  })
  void ctx
}
await Promise.all([chain(), review()])
const uniq = [...new Set(errors)]
if (uniq.length) { failed++; console.log('✗ Console có lỗi:', uniq.slice(0, 5)) } else { passed++; console.log('✓ Không có lỗi hay cảnh báo console') }
console.log(`\n${passed} đạt, ${failed} lỗi, ${Math.round((Date.now() - T0) / 1000)} giây`)
await browser.close(); ai.close(); process.kill(-dev.pid)
process.exit(failed ? 1 : 0)
