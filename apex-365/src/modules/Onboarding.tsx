import { useState } from 'react'
import { db, useProfile, useSettings } from '@/data/store'
import { supabase } from '@/data/supabase'
import { today } from '@/lib/dates'
import { Button, DateInput, Field, Input, Logo, Textarea } from '@/components/ui'

export function Onboarding() {
  const p = useProfile(), s = useSettings()
  const [f, setF] = useState({ full_name: p?.full_name ?? '', role_title: p?.role_title ?? '', company: p?.company ?? '', vision: p?.vision ?? '' })
  const [start, setStart] = useState<string | null>(today())
  const go = () => {
    db.update('profiles', p.id, f)
    db.update('user_settings', s.id, { program_start_date: start ?? today(), onboarded: true })
  }
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-lg content-center gap-5 p-6">
      <Logo />
      <div><h1 className="text-2xl font-semibold">Bắt đầu chu kỳ 365 ngày</h1><p className="mt-1 text-mute">Mỗi ngày 60 phút, mỗi tháng một năng lực. Ba phút thiết lập là đủ, mọi thứ đổi được sau trong Cài đặt.</p></div>
      <Field label="Tên của bạn">{(id) => <Input id={id} value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} autoComplete="name" />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vai trò">{(id) => <Input id={id} placeholder="Giám đốc Marketing & Kinh doanh" value={f.role_title} onChange={(e) => setF({ ...f, role_title: e.target.value })} />}</Field>
        <Field label="Doanh nghiệp">{(id) => <Input id={id} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />}</Field>
      </div>
      <Field label="Sau 12 tháng, điều gì phải khác đi?" hint="Một hoặc hai câu, càng đo được càng tốt.">{(id) => <Textarea id={id} rows={2} value={f.vision} onChange={(e) => setF({ ...f, vision: e.target.value })} />}</Field>
      <Field label="Ngày bắt đầu chương trình">{(id) => <DateInput id={id} value={start} onChange={setStart} />}</Field>
      <Button onClick={go}>Vào APEX 365</Button>
      {!supabase && <p className="text-[13px] text-mute">Bạn đang dùng chế độ Local: dữ liệu chỉ nằm trong trình duyệt này, không đồng bộ sang thiết bị khác và mất khi xoá dữ liệu trình duyệt. Hãy tải bản sao lưu JSON định kỳ trong Cài đặt.</p>}
    </div>
  )
}
