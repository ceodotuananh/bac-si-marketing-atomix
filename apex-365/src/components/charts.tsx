import { useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Table2 } from 'lucide-react'
import { Button, Empty } from './ui'
import { nf } from '@/lib/utils'

const tick = { fill: 'var(--mute)', fontSize: 12 }
const tip = { contentStyle: { background: 'var(--card)', border: '1px solid var(--line-strong)', borderRadius: 10, color: 'var(--ink)', fontSize: 13 }, labelStyle: { color: 'var(--mute)' }, itemStyle: { color: 'var(--ink)' }, isAnimationActive: false }
export interface Series { key: string; name: string }
type Row = { label: string } & Record<string, string | number | null>
const COLORS = ['var(--s1)', 'var(--s2)']
const DASH = [undefined, '5 4']

/** Khung biểu đồ: luôn có bảng số liệu thay thế để không phụ thuộc vào màu hay thao tác rê chuột. */
function Frame({ data, series, height, empty, unit = '', children }: { data: Row[]; series: Series[]; height: number; empty: string; unit?: string; children: ReactNode }) {
  const [table, setTable] = useState(false)
  if (!data.some((d) => series.some((s) => d[s.key] != null && d[s.key] !== 0))) return <Empty title="Chưa có dữ liệu">{empty}</Empty>
  return (
    <div>
      {series.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-4 text-[13px] text-mute">
          {series.map((s, i) => <span key={s.key} className="flex items-center gap-1.5"><svg width="20" height="8" aria-hidden><line x1="0" y1="4" x2="20" y2="4" stroke={COLORS[i]} strokeWidth="2.5" strokeDasharray={DASH[i]} /></svg>{s.name}</span>)}
        </div>
      )}
      {table ? (
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-mute"><th className="py-1 font-medium">Mục</th>{series.map((s) => <th key={s.key} className="py-1 text-right font-medium">{s.name}</th>)}</tr></thead>
          <tbody>{data.map((d) => <tr key={d.label} className="border-t border-line"><td className="py-1">{d.label}</td>{series.map((s) => <td key={s.key} className="py-1 text-right">{typeof d[s.key] === 'number' ? nf(d[s.key] as number, 1) + unit : '—'}</td>)}</tr>)}</tbody></table></div>
      ) : <div style={{ height }}><ResponsiveContainer width="100%" height="100%">{children as never}</ResponsiveContainer></div>}
      <div className="no-print mt-1 text-right"><Button variant="ghost" sm onClick={() => setTable(!table)}><Table2 className="size-3.5" />{table ? 'Xem biểu đồ' : 'Xem bảng'}</Button></div>
    </div>
  )
}
export function Trend({ data, series, domain, height = 220, empty, unit = '' }: { data: Row[]; series: Series[]; domain?: [number, number]; height?: number; empty: string; unit?: string }) {
  return (
    <Frame data={data} series={series} height={height} empty={empty} unit={unit}>
      <LineChart data={data} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
        <CartesianGrid stroke="var(--grid)" vertical={false} />
        <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: 'var(--grid)' }} minTickGap={16} />
        <YAxis tick={tick} tickLine={false} axisLine={false} domain={domain ?? [0, 'auto']} ticks={domain && [0, 1, 2, 3, 4, 5].map((i) => (domain[1] / 5) * i)} allowDecimals={false} width={48} />
        <Tooltip {...tip} formatter={(v) => `${nf(Number(v), 1)}${unit}`} cursor={{ stroke: 'var(--line-strong)' }} />
        {series.map((s, i) => <Line key={s.key} dataKey={s.key} name={s.name} stroke={COLORS[i]} strokeDasharray={DASH[i]} strokeWidth={2} dot={{ r: 4, fill: COLORS[i], stroke: 'var(--card)', strokeWidth: 2 }} activeDot={{ r: 5 }} connectNulls isAnimationActive={false} />)}
      </LineChart>
    </Frame>
  )
}
export function Columns({ data, name, height = 220, empty, unit = '' }: { data: Row[]; name: string; height?: number; empty: string; unit?: string }) {
  return (
    <Frame data={data} series={[{ key: 'value', name }]} height={height} empty={empty} unit={unit}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
        <CartesianGrid stroke="var(--grid)" vertical={false} />
        <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: 'var(--grid)' }} />
        <YAxis tick={tick} tickLine={false} axisLine={false} allowDecimals={false} width={48} />
        <Tooltip {...tip} formatter={(v) => `${nf(Number(v), 1)}${unit}`} cursor={{ fill: 'var(--soft)' }} />
        <Bar dataKey="value" name={name} fill="var(--s1)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
      </BarChart>
    </Frame>
  )
}
export function Bars({ data, name, empty, unit = '' }: { data: Row[]; name: string; empty: string; unit?: string }) {
  return (
    <Frame data={data} series={[{ key: 'value', name }]} height={data.length * 34 + 12} empty={empty} unit={unit}>
      <BarChart layout="vertical" data={data} margin={{ top: 0, right: 44, left: 0, bottom: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="label" tick={tick} tickLine={false} axisLine={false} width={104} />
        <Tooltip {...tip} formatter={(v) => `${nf(Number(v), 1)}${unit}`} cursor={{ fill: 'var(--soft)' }} />
        <Bar dataKey="value" name={name} fill="var(--s1)" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}>
          <LabelList dataKey="value" position="right" fill="var(--ink)" fontSize={12} formatter={(v) => `${nf(Number(v), 1)}${unit}`} />
        </Bar>
      </BarChart>
    </Frame>
  )
}
export function RadarView({ data, height = 280 }: { data: { label: string; value: number }[]; height?: number }) {
  return (
    <div style={{ height }} role="img" aria-label={`Biểu đồ radar: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="62%">
          <PolarGrid stroke="var(--line-strong)" />
          <PolarAngleAxis tickFormatter={(v: string) => v.replace("Efficiency", "Eff.")} dataKey="label" tick={tick} />
          <PolarRadiusAxis domain={[0, 10]} tickCount={6} tick={false} axisLine={false} />
          <Tooltip {...tip} />
          <Radar dataKey="value" name="Điểm" stroke="var(--s1)" strokeWidth={2} fill="var(--s1)" fillOpacity={0.18} dot={{ r: 3.5, fill: 'var(--s1)' }} isAnimationActive={false} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  )
}
