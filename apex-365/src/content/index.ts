import type { KnowledgeCategory } from '@/data/types'
import type { Article } from './build'
import { leaders } from './leaders'
import { biases } from './biases'
import { methods } from './methods'
import { assetArticles, leverages, models } from './business'

export type { Article }
export const CATEGORIES: KnowledgeCategory[] = [
  { id: 'leaders', name: 'Tư duy của những người tạo đòn bẩy lớn', description: 'Triết lý được ghi nhận, diễn giải và khung tư duy tổng hợp, có ghi rõ nguồn.', position: 1 },
  { id: 'biases', name: '12 thiên kiến tư duy', description: 'Nhận diện cơ chế và cách phá vỡ những lỗi suy nghĩ phổ biến.', position: 2 },
  { id: 'methods', name: '10 phương pháp tư duy', description: 'Quy trình từng bước, ví dụ và bài tập nối thẳng tới Thinking OS.', position: 3 },
  { id: 'leverage', name: '5 dạng đòn bẩy', description: 'Công nghệ, truyền thông, con người, vốn và sở hữu trí tuệ.', position: 4 },
  { id: 'models', name: 'Mô hình tư duy kinh doanh', description: '16 mô hình để phân tích và thiết kế doanh nghiệp.', position: 5 },
  { id: 'assets', name: '5 nhóm tài sản tích luỹ', description: 'Biến kinh nghiệm thành tài sản dùng lại được.', position: 6 },
  { id: 'personal', name: 'Ghi chú của tôi', description: 'Tri thức do bạn tự viết và liên kết.', position: 7 },
]
export const ARTICLES: Article[] = [...leaders, ...biases, ...methods, ...leverages, ...models, ...assetArticles]
export const ATTRIBUTION_LABEL = {
  documented: 'Triết lý được ghi nhận', interpretation: 'Diễn giải', apex: 'Khung tư duy APEX', established: 'Kiến thức đã công bố', personal: 'Ghi chú cá nhân',
} as const
export const wordCount = (a: { sections: { body: string | string[] }[]; summary: string }) =>
  [a.summary, ...a.sections.map((s) => (Array.isArray(s.body) ? s.body.join(' ') : s.body))].join(' ').split(/\s+/).length
