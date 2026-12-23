import type { Attribution, Section, SectionKind } from '@/data/types'

export interface Article {
  slug: string; category_id: string; group_name: string; title: string; subtitle: string; summary: string
  attribution: Attribution; source_note: string; tags: string[]; sections: Section[]
}
type Head = [slug: string, title: string, subtitle: string, summary: string]
const sec = (heading: string, kind: SectionKind, body: string | string[]): Section => ({ heading, kind, body })
const art = (cat: string, group: string, [slug, title, subtitle, summary]: Head, attribution: Attribution, source_note: string, tags: string[], sections: Section[]): Article =>
  ({ slug, category_id: cat, group_name: group, title, subtitle, summary, attribution, source_note, tags, sections })

/** Nguyên lý / mô hình: dùng cho nhóm A và E. */
export const principle = (cat: string, group: string, attribution: Attribution) =>
  (head: Head, b: { core: string; how: string[]; ex: string; bad: string[]; q: string[]; do: string; src: string; tags?: string[] }) =>
    art(cat, group, head, attribution, b.src, b.tags ?? [], [
      sec('Nguyên lý', 'text', b.core), sec('Cách áp dụng', 'steps', b.how), sec('Ví dụ kinh doanh', 'example', b.ex),
      sec('Sai lầm khi áp dụng', 'warning', b.bad), sec('Câu hỏi tự phản biện', 'questions', b.q), sec('Bài tập thực hành', 'exercise', b.do),
    ])

export const bias = (head: Head, b: { def: string; mech: string; life: string; biz: string; harm: string; ex: string; fix: string[]; q: string[]; do: string; src: string; tags?: string[] }) =>
  art('biases', '12 thiên kiến tư duy', head, 'established', b.src, b.tags ?? [], [
    sec('Định nghĩa', 'text', b.def), sec('Cơ chế tâm lý', 'text', b.mech), sec('Biểu hiện trong cuộc sống', 'text', b.life),
    sec('Biểu hiện trong kinh doanh', 'text', b.biz), sec('Tác hại', 'warning', b.harm), sec('Ví dụ thực tế', 'example', b.ex),
    sec('Phương pháp phá vỡ', 'steps', b.fix), sec('Câu hỏi phản biện', 'questions', b.q), sec('Bài tập thực hành', 'exercise', b.do),
  ])

export const method = (head: Head, b: { concept: string; steps: string[]; me: string; biz: string; q: string[]; do: string; cs: string; src: string; tags?: string[] }) =>
  art('methods', '10 phương pháp tư duy', head, 'established', b.src, b.tags ?? [], [
    sec('Khái niệm', 'text', b.concept), sec('Quy trình áp dụng từng bước', 'steps', b.steps), sec('Ví dụ cá nhân', 'example', b.me),
    sec('Ví dụ kinh doanh', 'example', b.biz), sec('Case study', 'text', b.cs), sec('Mẫu câu hỏi', 'questions', b.q), sec('Bài tập tương tác', 'exercise', b.do),
  ])

export const leverage = (head: Head, b: { mech: string; needs: string[]; cost: string; risk: string[]; scale: string; cs: string; tools: string[]; do: string; src: string; tags?: string[] }) =>
  art('leverage', '5 dạng đòn bẩy', head, 'apex', b.src, b.tags ?? [], [
    sec('Cơ chế', 'text', b.mech), sec('Điều kiện cần', 'bullets', b.needs), sec('Chi phí', 'text', b.cost), sec('Rủi ro', 'warning', b.risk),
    sec('Khả năng mở rộng', 'text', b.scale), sec('Case study', 'example', b.cs), sec('Công cụ áp dụng', 'bullets', b.tools), sec('Bài tập thực hành', 'exercise', b.do),
  ])

export const assetKind = (head: Head, b: { what: string; forms: string[]; how: string[]; ex: string; measure: string[]; bad: string[]; do: string; tags?: string[] }) =>
  art('assets', '5 nhóm tài sản tích luỹ', head, 'apex', 'Khung phân loại do APEX xây dựng để quản trị trong Compounding Engine; không phải chuẩn mực kế toán.', b.tags ?? [], [
    sec('Tài sản này là gì', 'text', b.what), sec('Các hình thức thường gặp', 'bullets', b.forms), sec('Biến kinh nghiệm thành tài sản', 'steps', b.how),
    sec('Ví dụ', 'example', b.ex), sec('Đo lường', 'bullets', b.measure), sec('Sai lầm thường gặp', 'warning', b.bad), sec('Bài tập thực hành', 'exercise', b.do),
  ])
