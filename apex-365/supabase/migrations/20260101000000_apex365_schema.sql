-- APEX 365 – lược đồ dữ liệu, khoá ngoại, chỉ mục và Row Level Security.
-- Quy ước: mọi bảng cá nhân có user_id; xoá mềm bằng deleted_at; id do ứng dụng cấp.
-- Khoá ngoại giữa các bảng cá nhân luôn gồm (cột tham chiếu, user_id) nên không thể
-- trỏ sang bản ghi của người khác, kể cả khi đoán được id.

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_at is not distinct from old.updated_at then new.updated_at := now(); end if;
  return new;
end $$;

-- ============ Hồ sơ và cài đặt ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  full_name text not null default '', role_title text not null default '', company text not null default '', vision text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  check (id = user_id)
);
create table public.user_settings (
  id uuid primary key references auth.users (id) on delete cascade,
  user_id uuid not null default auth.uid(),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  timezone text not null default 'Asia/Ho_Chi_Minh',
  program_start_date date,
  widgets jsonb not null default '[]', ai_permissions jsonb not null default '{}',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  check (id = user_id)
);

-- ============ Tri thức ============
create table public.knowledge_categories (
  id text primary key, name text not null, description text not null default '', position int not null default 0
);
create table public.knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade, -- null = bài hệ thống, chỉ đọc
  slug text not null, category_id text not null references public.knowledge_categories (id),
  group_name text not null default '', title text not null, subtitle text not null default '', summary text not null default '',
  attribution text not null default 'personal' check (attribution in ('documented', 'interpretation', 'apex', 'established', 'personal')),
  source_note text not null default '', sections jsonb not null default '[]',
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique nulls not distinct (user_id, slug)
);
create table public.article_progress (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  article_slug text not null, status text not null default 'reading' check (status in ('reading', 'read', 'applied')),
  favorite boolean not null default false, notes text not null default '', exercise_answer text not null default '',
  review_stage int not null default 0, next_review_on date, last_read_on date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, article_slug)
);

-- ============ Thực hành hằng ngày ============
create table public.daily_sessions (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_date date not null, blocks jsonb not null default '{}', article_slug text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, session_date), unique (id, user_id)
);
create table public.daily_tasks (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null, title text not null, done boolean not null default false, position int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  foreign key (session_id, user_id) references public.daily_sessions (id, user_id) on delete cascade
);
create table public.daily_reflections (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null unique,
  main_problem text not null default '', assumption text not null default '', possible_bias text not null default '', principle text not null default '',
  leverage_idea text not null default '', experiment_idea text not null default '', action text not null default '', asset_created text not null default '',
  lesson text not null default '', tomorrow_priority text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  foreign key (session_id, user_id) references public.daily_sessions (id, user_id) on delete cascade
);

-- ============ Tư duy → cơ hội → thử nghiệm → dự án → quyết định → tài sản ============
create table public.thinking_sessions (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '', problem text not null default '', context text not null default '', goal text not null default '',
  assumptions text not null default '', constraints text not null default '', data_available text not null default '',
  analysis jsonb not null default '{}', status text not null default 'draft' check (status in ('draft', 'done')),
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (id, user_id)
);
create table public.leverage_opportunities (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null, description text not null default '',
  leverage_type text not null default 'technology' check (leverage_type in ('technology', 'media', 'people', 'capital', 'ip')),
  impact int not null default 5 check (impact between 1 and 10), scalability int not null default 5 check (scalability between 1 and 10),
  repeatability int not null default 5 check (repeatability between 1 and 10), compounding int not null default 5 check (compounding between 1 and 10),
  risk_control int not null default 5 check (risk_control between 1 and 10), time_efficiency int not null default 5 check (time_efficiency between 1 and 10),
  max_loss text not null default '', next_step text not null default '',
  status text not null default 'idea' check (status in ('idea', 'evaluating', 'testing', 'validated', 'scaling', 'rejected')),
  article_slug text, thinking_session_id uuid,
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (id, user_id),
  foreign key (thinking_session_id, user_id) references public.thinking_sessions (id, user_id) on delete set null (thinking_session_id)
);
create table public.experiments (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null, hypothesis text not null default '', method text not null default '', success_metric text not null default '', kill_criteria text not null default '',
  budget numeric, start_on date, end_on date,
  status text not null default 'planned' check (status in ('planned', 'running', 'success', 'failed', 'inconclusive')),
  result text not null default '', lesson text not null default '', article_slug text, opportunity_id uuid,
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (id, user_id),
  foreign key (opportunity_id, user_id) references public.leverage_opportunities (id, user_id) on delete set null (opportunity_id)
);
create table public.projects (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null, project_type text not null default 'business' check (project_type in ('personal', 'business', 'ai', 'product', 'marketing', 'asset', 'experiment')),
  stage text not null default 'idea' check (stage in ('idea', 'research', 'testing', 'validated', 'building', 'scaling', 'completed')),
  goal text not null default '', context text not null default '', problem text not null default '', value_created text not null default '', target_customer text not null default '',
  leverage_used text[] not null default '{}', resources text not null default '', cost numeric, expected_revenue numeric, actual_revenue numeric,
  risks text not null default '', kpi text not null default '', results text not null default '', lessons text not null default '',
  start_on date, due_on date, opportunity_id uuid, experiment_id uuid,
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (id, user_id),
  foreign key (opportunity_id, user_id) references public.leverage_opportunities (id, user_id) on delete set null (opportunity_id),
  foreign key (experiment_id, user_id) references public.experiments (id, user_id) on delete set null (experiment_id)
);
create table public.project_tasks (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid not null, kind text not null default 'task' check (kind in ('milestone', 'task')), title text not null,
  done boolean not null default false, due_on date, done_on date, position int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete cascade
);
create table public.decisions (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null, decision_type text not null default 'type2' check (decision_type in ('type1', 'type2')),
  goal text not null default '', options jsonb not null default '[]', evidence text not null default '', assumptions text not null default '',
  probability int check (probability between 0 and 100), upside text not null default '', downside text not null default '', opportunity_cost text not null default '',
  reversibility int check (reversibility between 1 and 10), final_choice text not null default '', rationale text not null default '',
  decided_on date, review_on date, status text not null default 'open' check (status in ('open', 'decided', 'reviewed')),
  project_id uuid, thinking_session_id uuid, opportunity_id uuid,
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (id, user_id),
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete set null (project_id),
  foreign key (thinking_session_id, user_id) references public.thinking_sessions (id, user_id) on delete set null (thinking_session_id),
  foreign key (opportunity_id, user_id) references public.leverage_opportunities (id, user_id) on delete set null (opportunity_id)
);
create table public.decision_outcomes (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  decision_id uuid not null unique, result text not null check (result in ('success', 'partial', 'failure')),
  actual_result text not null default '', lesson text not null default '',
  info_quality int not null check (info_quality between 1 and 5), reasoning_quality int not null check (reasoning_quality between 1 and 5), alternatives_quality int not null check (alternatives_quality between 1 and 5),
  luck_factor text not null default '', reviewed_on date not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  foreign key (decision_id, user_id) references public.decisions (id, user_id) on delete cascade
);
create table public.assets (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null, asset_type text not null check (asset_type in ('knowledge', 'system', 'digital', 'distribution', 'economic')),
  description text not null default '', created_on date not null default current_date, project_id uuid, use_value text not null default '',
  reusability int not null default 5 check (reusability between 1 and 10), completeness int not null default 50 check (completeness between 0 and 100),
  usage_count int not null default 0 check (usage_count >= 0), last_used_on date, economic_value numeric,
  status text not null default 'draft' check (status in ('draft', 'active', 'needs_upgrade', 'retired')), url text not null default '',
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  foreign key (project_id, user_id) references public.projects (id, user_id) on delete set null (project_id)
);

-- ============ Review, mục tiêu, chương trình ============
create table public.weekly_reviews (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  period_key text not null, period_start date not null, completed boolean not null default false,
  biggest_win text not null default '', biggest_problem text not null default '', bottleneck text not null default '', wrong_assumptions text not null default '',
  leverage_opportunity text not null default '', new_assets text not null default '', stop_doing text not null default '', priorities text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, period_key)
);
create table public.monthly_reviews (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  period_key text not null, period_start date not null, completed boolean not null default false,
  thinking_quality int check (thinking_quality between 1 and 10), decision_quality int check (decision_quality between 1 and 10), leverage_capability int check (leverage_capability between 1 and 10),
  experiment_velocity int check (experiment_velocity between 1 and 10), asset_growth int check (asset_growth between 1 and 10), system_independence int check (system_independence between 1 and 10),
  compounding_progress int check (compounding_progress between 1 and 10),
  highlights text not null default '', adjustments text not null default '', next_focus text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, period_key)
);
create table public.quarterly_reviews (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  period_key text not null, period_start date not null, completed boolean not null default false,
  system_score int check (system_score between 1 and 10), goal_score int check (goal_score between 1 and 10), asset_score int check (asset_score between 1 and 10), leverage_score int check (leverage_score between 1 and 10),
  system_review text not null default '', goal_review text not null default '', asset_review text not null default '', leverage_review text not null default '',
  reallocation text not null default '', priorities text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, period_key)
);
create table public.annual_reviews (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  period_key text not null, period_start date not null, completed boolean not null default false,
  summary text not null default '', capability_review text not null default '', asset_review text not null default '', decision_review text not null default '',
  project_review text not null default '', next_strategy text not null default '', priorities text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, period_key)
);
create table public.goals (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null, horizon text not null check (horizon in ('month', 'quarter', 'year')), period_key text not null default '', metric text not null default '',
  target numeric, current numeric, status text not null default 'active' check (status in ('active', 'done', 'dropped')), notes text not null default '', source_review text,
  tags text[] not null default '{}', favorite boolean not null default false, archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.program_progress (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month int not null check (month between 1 and 12), milestones boolean[] not null default '{false,false,false,false}', notes text not null default '',
  experiment_result text not null default '', output_note text not null default '', kpi_values text[] not null default '{}', completed_on date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, month)
);
create table public.notifications (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null, title text not null, body text not null default '', link text not null default '/', read boolean not null default false, due_on date,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, key)
);

-- ============ AI Coach ============
create table public.ai_conversations (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null default '', mode text not null check (mode in ('thinking', 'strategic', 'challenger', 'leverage', 'architect', 'reflection', 'weekly')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (id, user_id)
);
create table public.ai_messages (
  id uuid primary key, user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  conversation_id uuid not null, role text not null check (role in ('user', 'assistant')), content text not null,
  context_text text not null default '', context_sources text[] not null default '{}',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
  foreign key (conversation_id, user_id) references public.ai_conversations (id, user_id) on delete cascade
);

-- ============ Chỉ mục: theo người dùng, theo khoá ngoại và theo cột hay lọc ============
create index on public.daily_tasks (session_id);
create index on public.leverage_opportunities (user_id, status);
create index on public.leverage_opportunities (thinking_session_id);
create index on public.experiments (user_id, status);
create index on public.experiments (opportunity_id);
create index on public.projects (user_id, stage);
create index on public.projects (opportunity_id);
create index on public.projects (experiment_id);
create index on public.project_tasks (project_id);
create index on public.decisions (user_id, review_on);
create index on public.decisions (project_id);
create index on public.decisions (thinking_session_id);
create index on public.decisions (opportunity_id);
create index on public.assets (user_id, created_on);
create index on public.assets (project_id);
create index on public.goals (user_id, period_key);
create index on public.ai_messages (conversation_id);
create index on public.knowledge_articles (category_id);
create index on public.daily_tasks (user_id);
create index on public.daily_reflections (user_id);
create index on public.thinking_sessions (user_id);
create index on public.project_tasks (user_id);
create index on public.decision_outcomes (user_id);
create index on public.ai_conversations (user_id);
create index on public.ai_messages (user_id);

-- ============ RLS: mỗi người chỉ thấy và sửa dữ liệu của mình ============
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'user_settings', 'article_progress', 'daily_sessions', 'daily_tasks', 'daily_reflections', 'thinking_sessions', 'leverage_opportunities',
    'experiments', 'projects', 'project_tasks', 'decisions', 'decision_outcomes', 'assets', 'weekly_reviews', 'monthly_reviews', 'quarterly_reviews',
    'annual_reviews', 'goals', 'program_progress', 'notifications', 'ai_conversations', 'ai_messages', 'knowledge_articles'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    if t = 'knowledge_articles' then
      execute 'create policy "read own or system" on public.knowledge_articles for select to authenticated using (user_id is null or user_id = (select auth.uid()))';
    else
      execute format('create policy "read own" on public.%I for select to authenticated using (user_id = (select auth.uid()))', t);
    end if;
    execute format('create policy "insert own" on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format('create policy "update own" on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('create policy "delete own" on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
alter table public.knowledge_categories enable row level security;
create policy "read categories" on public.knowledge_categories for select to authenticated using (true);
revoke all on public.knowledge_categories from anon, authenticated;
grant select on public.knowledge_categories to authenticated;
