import { useState, type FormEvent } from 'react'
import { supabase } from '@/data/supabase'
import { Button, Field, Input, Logo, Notice } from '@/components/ui'

const VI: [RegExp, string][] = [
  [/invalid login credentials/i, 'Email hoặc mật khẩu chưa đúng.'], [/already registered/i, 'Email này đã có tài khoản. Hãy đăng nhập.'],
  [/not confirmed/i, 'Email chưa được xác nhận. Hãy mở thư xác nhận trong hộp thư.'], [/at least|weak/i, 'Mật khẩu chưa đủ mạnh. Dùng tối thiểu 8 ký tự.'], [/rate limit|too many/i, 'Bạn thử quá nhiều lần. Hãy chờ vài phút.'],
  [/fetch|network/i, 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'],
]
const vi = (m: string) => VI.find(([r]) => r.test(m))?.[1] ?? m

export function AuthScreen() {
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ok, setOk] = useState('')
  const go = (m: typeof mode) => { setMode(m); setErr(''); setOk('') }
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setOk('')
    const a = supabase!.auth, email = f.email.trim()
    try {
      if (mode === 'in') { const { error } = await a.signInWithPassword({ email, password: f.password }); if (error) throw error }
      else if (mode === 'up') {
        const { data, error } = await a.signUp({ email, password: f.password, options: { data: { full_name: f.name.trim() }, emailRedirectTo: location.origin } })
        if (error) throw error
        if (!data.session) setOk('Đã tạo tài khoản. Hãy mở thư xác nhận trong hộp thư để đăng nhập.')
      } else { const { error } = await a.resetPasswordForEmail(email, { redirectTo: location.origin }); if (error) throw error; setOk('Nếu email có tài khoản, bạn sẽ nhận được liên kết đặt lại mật khẩu.') }
    } catch (x) { setErr(vi(x instanceof Error ? x.message : String(x))) }
    setBusy(false)
  }
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden flex-col justify-between bg-side p-12 text-white lg:flex">
        <Logo light />
        <div><p className="text-5xl font-semibold leading-[1.1] tracking-tight">Think beyond<br /><span className="text-gold">linear.</span></p><p className="mt-5 max-w-md leading-relaxed text-white/75">Hệ điều hành cá nhân để nghĩ rõ hơn, quyết tốt hơn, xây đòn bẩy và tích luỹ tài sản suốt 365 ngày.</p></div>
        <p className="text-sm text-white/60">Dữ liệu của bạn được phân quyền riêng cho từng tài khoản.</p>
      </div>
      <form onSubmit={submit} className="mx-auto grid w-full max-w-sm content-center gap-4 p-6">
        <div className="lg:hidden"><Logo /></div>
        <h1 className="text-2xl font-semibold">{mode === 'in' ? 'Đăng nhập' : mode === 'up' ? 'Tạo tài khoản' : 'Đặt lại mật khẩu'}</h1>
        {err && <Notice tone="error">{err}</Notice>}{ok && <Notice>{ok}</Notice>}
        {mode === 'up' && <Field label="Họ và tên">{(id) => <Input id={id} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>}
        <Field label="Email">{(id) => <Input id={id} type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}</Field>
        {mode !== 'reset' && <Field label="Mật khẩu" hint={mode === 'up' ? 'Tối thiểu 8 ký tự.' : undefined}>{(id) => <Input id={id} type="password" required minLength={mode === 'up' ? 8 : undefined} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}</Field>}
        <Button type="submit" disabled={busy}>{busy ? 'Đang xử lý…' : mode === 'in' ? 'Đăng nhập' : mode === 'up' ? 'Tạo tài khoản' : 'Gửi liên kết'}</Button>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <button type="button" className="font-medium text-brand" onClick={() => go(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'Tạo tài khoản mới' : 'Quay lại đăng nhập'}</button>
          {mode === 'in' && <button type="button" className="text-mute" onClick={() => go('reset')}>Quên mật khẩu</button>}
        </div>
      </form>
    </div>
  )
}
export function NewPassword({ done }: { done: () => void }) {
  const [p, setP] = useState(''), [err, setErr] = useState('')
  const save = async (e: FormEvent) => { e.preventDefault(); const { error } = await supabase!.auth.updateUser({ password: p }); if (error) setErr(vi(error.message)); else done() }
  return (
    <form onSubmit={save} className="mx-auto grid min-h-dvh w-full max-w-sm content-center gap-4 p-6"><Logo /><h1 className="text-2xl font-semibold">Mật khẩu mới</h1>{err && <Notice tone="error">{err}</Notice>}
      <Field label="Mật khẩu mới" hint="Tối thiểu 8 ký tự.">{(id) => <Input id={id} type="password" minLength={8} required autoComplete="new-password" value={p} onChange={(e) => setP(e.target.value)} />}</Field><Button type="submit">Lưu mật khẩu</Button></form>
  )
}
