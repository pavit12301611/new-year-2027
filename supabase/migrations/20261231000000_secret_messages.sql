-- Anonymous secret messages for the New Year 2027 site.
-- Visitors can INSERT only. Nothing in the browser can read the rows.
create table if not exists public.secret_messages (
  id bigint generated always as identity primary key,
  message text not null check (char_length(message) between 1 and 500),
  created_at timestamptz not null default now()
);

alter table public.secret_messages enable row level security;

revoke all on public.secret_messages from anon, authenticated;
grant insert on public.secret_messages to anon, authenticated;
grant usage on sequence public.secret_messages_id_seq to anon, authenticated;

create policy "anyone can leave an anonymous message"
  on public.secret_messages
  for insert
  to anon, authenticated
  with check (char_length(message) between 1 and 500);
