-- MONEVO: liên kết Telegram bot với tài khoản. Chạy một lần trong Supabase SQL Editor.
alter table public.bank_keys add column if not exists telegram_chat_id bigint unique;
