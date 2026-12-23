/** Sinh supabase/seed.sql từ src/content để nội dung chỉ có một nguồn duy nhất. Chạy: npm run seed:generate */
import { writeFileSync } from 'node:fs'
import { ARTICLES, CATEGORIES } from '../src/content'
import { stableId } from '../src/data/defaults'

const q = (s: string) => `'${s.replace(/'/g, "''")}'`
const arr = (a: string[]) => `array[${a.map(q).join(', ')}]::text[]`
const cats = CATEGORIES.map((c) => `  (${q(c.id)}, ${q(c.name)}, ${q(c.description)}, ${c.position})`).join(',\n')
const arts = ARTICLES.map((a) => `  (${q(stableId('apex-system', a.slug))}, null, ${[a.slug, a.category_id, a.group_name, a.title, a.subtitle, a.summary, a.attribution, a.source_note].map(q).join(', ')}, ${q(JSON.stringify(a.sections))}::jsonb, ${arr(a.tags)})`).join(',\n')
writeFileSync('supabase/seed.sql', `-- TỆP SINH TỰ ĐỘNG từ src/content. Không sửa tay; chạy: npm run seed:generate
-- Chạy lại nhiều lần an toàn: bài hệ thống được cập nhật, dữ liệu người dùng không bị đụng tới.
insert into public.knowledge_categories (id, name, description, position) values
${cats}
on conflict (id) do update set name = excluded.name, description = excluded.description, position = excluded.position;

insert into public.knowledge_articles (id, user_id, slug, category_id, group_name, title, subtitle, summary, attribution, source_note, sections, tags) values
${arts}
on conflict (id) do update set slug = excluded.slug, category_id = excluded.category_id, group_name = excluded.group_name, title = excluded.title, subtitle = excluded.subtitle,
  summary = excluded.summary, attribution = excluded.attribution, source_note = excluded.source_note, sections = excluded.sections, tags = excluded.tags;
`)
console.log(`seed.sql: ${CATEGORIES.length} nhóm, ${ARTICLES.length} bài`)
