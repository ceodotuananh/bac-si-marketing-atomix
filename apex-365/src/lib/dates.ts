/** Mọi phép tính ngày dùng chuỗi YYYY-MM-DD theo múi giờ của người dùng, tránh lệch ngày do UTC. */
let tz = 'Asia/Ho_Chi_Minh'
export const setTimezone = (t: string) => { tz = t || 'Asia/Ho_Chi_Minh' }

export const isoInTz = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
export const today = () => isoInTz(new Date())
export const hourNow = () => Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date()))

const utc = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const back = (ms: number) => new Date(ms).toISOString().slice(0, 10)
export const addDays = (iso: string, n: number) => back(utc(iso) + n * 864e5)
export const diffDays = (a: string, b: string) => Math.round((utc(a) - utc(b)) / 864e5)
/** 1 = thứ Hai … 7 = Chủ nhật */
export const weekday = (iso: string) => new Date(utc(iso)).getUTCDay() || 7
export const startOfWeek = (iso: string) => addDays(iso, 1 - weekday(iso))
export const monthOf = (iso: string) => iso.slice(0, 7)
export const quarterOf = (iso: string) => `${iso.slice(0, 4)}-Q${Math.ceil(Number(iso.slice(5, 7)) / 3)}`

/** Nhận ngày YYYY-MM-DD hoặc timestamp ISO, trả DD/MM/YYYY. */
export const fmtDate = (v?: string | null) => {
  if (!v) return '—'
  const iso = v.length > 10 ? isoInTz(new Date(v)) : v
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}
export const dayOfTs = (ts: string) => (ts.length > 10 ? isoInTz(new Date(ts)) : ts)
export const fmtMonth = (m: string) => `${m.slice(5, 7)}/${m.slice(0, 4)}`
const WD = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật']
export const weekdayName = (iso: string) => WD[weekday(iso) - 1]

/** Chấp nhận D/M/YYYY; trả null nếu ngày không tồn tại. */
export const parseVnDate = (s: string): string | null => {
  const m = s.trim().match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/)
  if (!m) return null
  const iso = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  const t = utc(iso)
  return !Number.isNaN(t) && back(t) === iso ? iso : null
}

export type PeriodKind = 'week' | 'month' | 'quarter' | 'year'
export interface Period { key: string; start: string; end: string; label: string }

const lastDay = (y: number, m: number) => back(Date.UTC(y, m, 0))
/** Kỳ chứa ngày `iso`. Tuần theo ISO (thứ Hai – Chủ nhật). */
export function periodOf(kind: PeriodKind, iso: string): Period {
  const y = Number(iso.slice(0, 4)), m = Number(iso.slice(5, 7))
  if (kind === 'week') {
    const start = startOfWeek(iso), thu = addDays(start, 3)
    const ty = thu.slice(0, 4)
    const n = Math.floor(diffDays(thu, `${ty}-01-01`) / 7) + 1
    return { key: `${ty}-W${String(n).padStart(2, '0')}`, start, end: addDays(start, 6), label: `Tuần ${n}, ${fmtDate(start)} – ${fmtDate(addDays(start, 6))}` }
  }
  if (kind === 'month') return { key: iso.slice(0, 7), start: `${iso.slice(0, 7)}-01`, end: lastDay(y, m), label: `Tháng ${m}/${y}` }
  if (kind === 'quarter') {
    const q = Math.ceil(m / 3), sm = q * 3 - 2
    return { key: `${y}-Q${q}`, start: `${y}-${String(sm).padStart(2, '0')}-01`, end: lastDay(y, sm + 2), label: `Quý ${q}/${y}` }
  }
  return { key: String(y), start: `${y}-01-01`, end: `${y}-12-31`, label: `Năm ${y}` }
}
export const shiftPeriod = (kind: PeriodKind, p: Period, dir: 1 | -1) => periodOf(kind, dir > 0 ? addDays(p.end, 1) : addDays(p.start, -1))
/** n tháng gần nhất (cũ → mới), tính cả tháng của `iso`. */
export const lastMonths = (iso: string, n: number) => {
  const out: string[] = []
  let p = periodOf('month', iso)
  for (let i = 0; i < n; i++) { out.unshift(p.key); p = shiftPeriod('month', p, -1) }
  return out
}
