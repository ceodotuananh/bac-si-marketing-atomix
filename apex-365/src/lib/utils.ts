import clsx, { type ClassValue } from 'clsx'
export const cn = (...a: ClassValue[]) => clsx(a)
/** So khớp không phân biệt dấu tiếng Việt: "don bay" tìm được "đòn bẩy". */
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
export const matches = (q: string, ...fields: unknown[]) => {
  const words = fold(q).split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const hay = fold(fields.flat().filter((f) => f != null).join(' '))
  return words.every((w) => hay.includes(w))
}
export const nf = (n: number | null | undefined, digits = 0) => (n == null ? '—' : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(n))
export const vnd = (n: number | null | undefined) => (n == null ? '—' : `${nf(n)} ₫`)
export const pct = (n: number | null | undefined) => (n == null ? '—' : `${Math.round(n * 100)}%`)
export const avg = (xs: (number | null | undefined)[]) => { const v = xs.filter((x): x is number => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
export const mins = (sec: number) => (sec >= 3600 ? `${nf(sec / 3600, 1)} giờ` : `${Math.round(sec / 60)} phút`)

export function download(name: string, content: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
const cell = (v: unknown) => {
  let s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
  // Chặn CSV injection: ô chữ bắt đầu bằng ký tự công thức sẽ bị Excel/Sheets thực thi.
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
export const toCsv = (rows: Record<string, unknown>[], cols: { key: string; label: string }[]) =>
  [cols.map((c) => cell(c.label)).join(','), ...rows.map((r) => cols.map((c) => cell(r[c.key])).join(','))].join('\r\n')
/** Có BOM để Excel mở đúng tiếng Việt. */
export const exportCsv = (name: string, rows: Record<string, unknown>[], cols: { key: string; label: string }[]) =>
  download(name, '\ufeff' + toCsv(rows, cols), 'text/csv;charset=utf-8')
