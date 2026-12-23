import { BarChart3, BookOpen, BrainCircuit, Briefcase, CalendarCheck, Compass, Layers, LayoutDashboard, Lightbulb, MessagesSquare, Radar, Scale, Settings, Sunrise } from 'lucide-react'

export const NAV = [
  { id: 'overview', to: '/', label: 'Overview', vi: 'Bảng điều hành', icon: LayoutDashboard },
  { id: 'knowledge', to: '/knowledge', label: 'Knowledge Center', vi: 'Thư viện lý thuyết', icon: BookOpen },
  { id: 'thinking', to: '/thinking', label: 'Thinking OS', vi: 'Hệ thống tư duy', icon: BrainCircuit },
  { id: 'intelligence', to: '/intelligence', label: 'Intelligence OS', vi: 'Học hỏi và tri thức', icon: Lightbulb },
  { id: 'decisions', to: '/decisions', label: 'Decision Engine', vi: 'Hệ thống ra quyết định', icon: Scale },
  { id: 'leverage', to: '/leverage', label: 'Leverage Radar', vi: 'Phát hiện cơ hội đòn bẩy', icon: Radar },
  { id: 'business', to: '/business', label: 'Business OS', vi: 'Phát triển kinh doanh', icon: Briefcase },
  { id: 'compounding', to: '/compounding', label: 'Compounding Engine', vi: 'Quản trị tài sản', icon: Layers },
  { id: 'daily', to: '/daily', label: 'Daily Upgrade', vi: 'Thực hành hàng ngày', icon: Sunrise },
  { id: 'reviews', to: '/reviews', label: 'Weekly & Monthly Review', vi: 'Đánh giá định kỳ', icon: CalendarCheck },
  { id: 'evolution', to: '/evolution', label: '365 Evolution Plan', vi: 'Chương trình 12 tháng', icon: Compass },
  { id: 'reports', to: '/reports', label: 'Analytics & Reports', vi: 'Báo cáo và phân tích', icon: BarChart3 },
] as const
export const TOOLS = [
  { id: 'coach', to: '/coach', label: 'APEX Intelligence', vi: 'AI Coach', icon: MessagesSquare },
  { id: 'settings', to: '/settings', label: 'Cài đặt', vi: 'Hồ sơ và dữ liệu', icon: Settings },
] as const
