import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Download, LogOut, RotateCcw, Trash2, Upload } from 'lucide-react'
import { db, useProfile, useSettings, useTable } from '@/data/store'
import { supabase } from '@/data/supabase'
import { AI_SOURCES, TABLES, type TableName, type UserSettings } from '@/data/types'
import { ENTITIES, type SearchTable } from '@/data/specs'
import { SOURCE_LABEL, SOURCE_SCOPE } from '@/data/aiContext'
import { download } from '@/lib/utils'
import { addDays, fmtDate, today } from '@/lib/dates'
import { PROGRAM_DAYS } from '@/content/program'
import { Button, Card, Check, confirmDialog, DateInput, Field, IconButton, Input, LinkButton, Notice, Page, Select, Textarea, toast } from '@/components/ui'

const ZONES = ['Asia/Ho_Chi_Minh', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney', 'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles', 'UTC']
const backup = () => download(`apex365-backup-${today()}.json`, JSON.stringify(db.exportAll(), null, 2), 'application/json')

export default function Settings() {
  const p = useProfile(), s = useSettings(), { hash } = useLocation()
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView() }, [hash])
  if (!p || !s) return null
  const setP = (x: object) => db.update('profiles', p.id, x), setS = (x: Partial<UserSettings>) => db.update('user_settings', s.id, x)
  return (
    <Page title="Cài đặt" vi="Hồ sơ, chương trình, quyền dữ liệu cho AI và bản sao lưu.">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Hồ sơ"><div className="grid gap-4"><Field label="Tên">{(id) => <Input id={id} value={p.full_name} onChange={(e) => setP({ full_name: e.target.value })} />}</Field><Field label="Vai trò">{(id) => <Input id={id} value={p.role_title} onChange={(e) => setP({ role_title: e.target.value })} />}</Field><Field label="Doanh nghiệp">{(id) => <Input id={id} value={p.company} onChange={(e) => setP({ company: e.target.value })} />}</Field><Field label="Tầm nhìn 12 tháng">{(id) => <Textarea id={id} value={p.vision} onChange={(e) => setP({ vision: e.target.value })} />}</Field></div></Card>
        <div className="grid content-start gap-5">
          <Card title="Hiển thị"><div className="grid gap-4"><Field label="Giao diện">{(id) => <Select id={id} value={s.theme} onChange={(v) => setS({ theme: v as UserSettings['theme'] })} options={[{ value: 'system', label: 'Theo thiết bị' }, { value: 'light', label: 'Sáng' }, { value: 'dark', label: 'Tối' }]} />}</Field><Field label="Múi giờ" hint="Quyết định khi nào sang ngày mới.">{(id) => <Select id={id} value={s.timezone} onChange={(timezone) => setS({ timezone })} options={[...new Set([...ZONES, s.timezone])].map((z) => ({ value: z, label: z.replace('_', ' ') }))} />}</Field><LinkButton variant="outline" to="/" className="justify-self-start">Tuỳ chỉnh widget trên Overview</LinkButton></div></Card>
          <Card title="Chương trình 365 ngày"><Field label="Ngày bắt đầu" hint="Đổi ngày để dời lịch hoặc bắt đầu chu kỳ mới. Dữ liệu cũ được giữ nguyên.">{(id) => <DateInput id={id} value={s.program_start_date} onChange={(program_start_date) => setS({ program_start_date })} />}</Field>{s.program_start_date && <p className="mt-2 text-sm text-mute">Kết thúc ngày {fmtDate(addDays(s.program_start_date, PROGRAM_DAYS - 1))}</p>}</Card>
        </div>
        <section id="ai" className="scroll-mt-20"><Card title="Quyền dữ liệu cho AI Coach"><p className="mb-3 text-sm text-mute">Mặc định tắt hết. Nguồn được bật chỉ xuất hiện như một lựa chọn; mỗi tin nhắn bạn vẫn tự chọn và xem trước.</p>{AI_SOURCES.map((k) => <Check key={k} checked={s.ai_permissions[k]} onChange={(v) => setS({ ai_permissions: { ...s.ai_permissions, [k]: v } })}><span className="font-medium text-ink">{SOURCE_LABEL[k]}</span><span className="block text-[13px] text-mute">{SOURCE_SCOPE[k]}</span></Check>)}</Card></section>
        <div className="grid content-start gap-5"><Data />{supabase && <Account />}</div>
      </div>
      <Trash />
    </Page>
  )
}
function Data() {
  const file = useRef<HTMLInputElement>(null), [raw, setRaw] = useState<{ name: string; data: unknown; n: number } | null>(null), [err, setErr] = useState('')
  const read = async (f?: File) => {
    setErr(''); setRaw(null); if (!f) return
    try {
      const data = JSON.parse(await f.text()) as { app?: string; tables?: Record<string, unknown[]> }
      if (data?.app !== 'apex-365' || !data.tables) throw new Error('Tệp không phải bản sao lưu APEX 365.')
      setRaw({ name: f.name, data, n: Object.values(data.tables).reduce((a, r) => a + (Array.isArray(r) ? r.length : 0), 0) })
    } catch (e) { setErr(e instanceof SyntaxError ? 'Tệp JSON bị hỏng.' : (e as Error).message) }
    if (file.current) file.current.value = ''
  }
  const load = async (mode: 'merge' | 'replace') => {
    if (mode === 'replace' && !(await confirmDialog('Thay toàn bộ dữ liệu?', 'Dữ liệu hiện tại sẽ bị thay bằng nội dung trong tệp. Hệ thống sẽ tải một bản sao lưu hiện tại xuống trước.', 'Thay toàn bộ'))) return
    try { if (mode === 'replace') backup(); const n = db.importAll(raw!.data, mode); await db.flush(); toast(`Đã khôi phục ${n} bản ghi.`); setRaw(null) } catch (e) { setErr((e as Error).message) }
  }
  const wipe = async () => { if (await confirmDialog('Xoá toàn bộ dữ liệu?', 'Mọi bản ghi, kể cả thùng rác, sẽ bị xoá vĩnh viễn. Hệ thống sẽ tải một bản sao lưu xuống trước.', 'Xoá vĩnh viễn')) { backup(); db.wipe(); await db.flush(); location.assign('/') } }
  return (
    <Card title="Dữ liệu và bản sao lưu"><div className="grid gap-3">
      {!supabase && <Notice>Chế độ Local: dữ liệu chỉ nằm trong trình duyệt này. Xoá dữ liệu trình duyệt là mất. Hãy tải bản sao lưu ít nhất mỗi tuần.</Notice>}
      <div className="flex flex-wrap gap-2"><Button onClick={() => { backup(); toast('Đã tải bản sao lưu JSON.') }}><Download className="size-4" />Tải bản sao lưu JSON</Button><Button variant="outline" onClick={() => file.current?.click()}><Upload className="size-4" />Khôi phục từ tệp</Button><input ref={file} type="file" accept="application/json,.json" className="hidden" aria-label="Tệp sao lưu" onChange={(e) => void read(e.target.files?.[0])} /></div>
      {err && <Notice tone="error">{err}</Notice>}
      {raw && <div className="rounded-xl bg-soft p-4"><p><b>{raw.name}</b>, {raw.n} bản ghi</p><p className="mb-3 text-sm text-mute">Gộp: giữ dữ liệu hiện có, bản ghi trùng lấy theo tệp. Thay toàn bộ: chỉ còn nội dung trong tệp.</p><div className="flex flex-wrap gap-2"><Button sm onClick={() => void load('merge')}>Gộp vào dữ liệu hiện tại</Button><Button sm variant="outline" onClick={() => void load('replace')}>Thay toàn bộ</Button><Button sm variant="ghost" onClick={() => setRaw(null)}>Huỷ</Button></div></div>}
      <LinkButton variant="ghost" className="justify-self-start" to="/reports">Xuất CSV trong Analytics & Reports</LinkButton>
      <Button variant="danger" className="justify-self-start" onClick={() => void wipe()}><Trash2 className="size-4" />Xoá toàn bộ dữ liệu</Button>
    </div></Card>
  )
}
function Account() {
  const [pw, setPw] = useState(''), [busy, setBusy] = useState(false)
  const change = async () => { setBusy(true); const { error } = await supabase!.auth.updateUser({ password: pw }); setBusy(false); if (error) toast(error.message, { tone: 'error' }); else { setPw(''); toast('Đã đổi mật khẩu.') } }
  return <Card title="Tài khoản"><Field label="Mật khẩu mới" hint="Ít nhất 8 ký tự.">{(id) => <Input id={id} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />}</Field><div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" disabled={busy || pw.length < 8} onClick={() => void change()}>Đổi mật khẩu</Button><Button variant="ghost" onClick={async () => { await db.flush(); if (db.save === 'error' && !(await confirmDialog('Còn dữ liệu chưa lưu', 'Đăng xuất bây giờ sẽ mất các thay đổi chưa gửi được lên máy chủ.', 'Vẫn đăng xuất'))) return; await supabase!.auth.signOut() }}><LogOut className="size-4" />Đăng xuất</Button></div></Card>
}
const EXTRA: Partial<Record<TableName, string>> = { project_tasks: 'Hạng mục dự án', daily_tasks: 'Việc của ngày', ai_conversations: 'Hội thoại AI' }
function Trash() {
  // Đăng ký mọi bảng (thứ tự cố định) để danh sách tự cập nhật khi khôi phục từ nơi khác.
  for (const t of TABLES) useTable(t) // eslint-disable-line react-hooks/rules-of-hooks
  const rows = TABLES.flatMap((t) => (t in ENTITIES || EXTRA[t] ? db.all(t) as { id: string; deleted_at: string | null; title?: string }[] : []).filter((r) => r.deleted_at).map((r) => ({ t, r, label: EXTRA[t] ?? ENTITIES[t as SearchTable].label, name: t in ENTITIES ? ENTITIES[t as SearchTable].title(r as never) : r.title || 'Không tên' }))).sort((a, b) => b.r.deleted_at!.localeCompare(a.r.deleted_at!))
  return (
    <Card title={`Thùng rác (${rows.length})`} action={rows.length > 0 && <Button sm variant="outline" onClick={async () => { if (await confirmDialog('Dọn thùng rác?', `${rows.length} bản ghi sẽ bị xoá vĩnh viễn.`, 'Xoá vĩnh viễn')) rows.forEach((x) => db.purge(x.t, x.r.id)) }}>Dọn sạch</Button>}>
      {rows.length ? <ul className="divide-y divide-line">{rows.map((x) => <li key={x.r.id} className="flex items-center gap-2 py-1.5"><span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.name}</span><span className="text-[13px] text-mute">{x.label}, xoá ngày {fmtDate(x.r.deleted_at)}</span></span><Button sm variant="outline" onClick={() => db.restore(x.t, x.r.id)}><RotateCcw className="size-4" />Khôi phục</Button><IconButton label={`Xoá vĩnh viễn ${x.name}`} onClick={async () => { if (await confirmDialog('Xoá vĩnh viễn?', x.name, 'Xoá vĩnh viễn')) db.purge(x.t, x.r.id) }}><Trash2 className="size-4" /></IconButton></li>)}</ul> : <p className="text-sm text-mute">Bản ghi bạn xoá sẽ nằm ở đây và khôi phục được.</p>}
    </Card>
  )
}
