-- RepoPitch schema. Run once in the Supabase SQL editor.

create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  repo_key text not null,
  repo_url text not null,
  name text not null,
  theme_id text not null,
  description text not null default '',
  deck jsonb not null,
  synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, repo_key)
);
alter table public.decks enable row level security;
create policy "decks_select_own" on public.decks for select to authenticated using ((select auth.uid()) = user_id);
create policy "decks_insert_own" on public.decks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "decks_update_own" on public.decks for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "decks_delete_own" on public.decks for delete to authenticated using ((select auth.uid()) = user_id);

-- Read-only share links. No direct table access: only the two functions below.
create table if not exists public.shared_decks (
  id text primary key,
  deck jsonb not null,
  theme_id text not null,
  created_at timestamptz not null default now()
);
alter table public.shared_decks enable row level security;

create or replace function public.create_share(p_deck jsonb, p_theme text) returns text
language plpgsql security definer set search_path = public as $$
declare v_id text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
begin
  insert into public.shared_decks (id, deck, theme_id) values (v_id, p_deck, p_theme);
  return v_id;
end $$;

create or replace function public.get_share(p_id text) returns table (deck jsonb, theme_id text)
language sql security definer set search_path = public as $$
  select s.deck, s.theme_id from public.shared_decks s where s.id = p_id;
$$;
grant execute on function public.create_share(jsonb, text) to anon, authenticated;
grant execute on function public.get_share(text) to anon, authenticated;

-- Notes for changes the editor could not apply.
create table if not exists public.revision_notes (
  id bigint generated always as identity primary key,
  repo_url text not null,
  slide_number int,
  note text not null check (char_length(note) <= 500),
  outcome text,
  created_at timestamptz not null default now()
);
alter table public.revision_notes enable row level security;
create policy "notes_insert" on public.revision_notes for insert to anon, authenticated with check (true);

-- Lets a signed-in user delete their own account and decks.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.decks where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
