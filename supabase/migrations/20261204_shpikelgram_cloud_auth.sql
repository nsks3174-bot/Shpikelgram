-- Shpikelgram cloud auth/profile hardening
-- Run once in Supabase SQL Editor after the initial schema.

create unique index if not exists profiles_username_ci_uidx
  on public.profiles (lower(username));
create unique index if not exists profiles_system_username_ci_uidx
  on public.profiles (lower(system_username));

create or replace function public.prevent_username_collision()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.username := lower(regexp_replace(trim(new.username), '^@', ''));
  new.system_username := lower(regexp_replace(trim(new.system_username), '^@', ''));

  if new.username = new.system_username then
    raise exception 'Personal and system usernames must be different';
  end if;

  if exists (
    select 1 from public.profiles p
    where p.id <> new.id
      and (
        lower(p.username) in (new.username, new.system_username)
        or lower(p.system_username) in (new.username, new.system_username)
      )
  ) then
    raise exception 'Username is already taken';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_username_collision on public.profiles;
create trigger profiles_username_collision
before insert or update of username, system_username
on public.profiles
for each row execute function public.prevent_username_collision();

-- Helper avoids recursive RLS when checking chat membership.
create or replace function public.is_chat_member(target_chat uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.chat_members
    where chat_id = target_chat and user_id = auth.uid()
  );
$$;

grant execute on function public.is_chat_member(uuid) to authenticated;

drop policy if exists "Members can view chats" on public.chats;
create policy "Members can view chats"
on public.chats for select to authenticated
using (public.is_chat_member(id));

drop policy if exists "View chat members" on public.chat_members;
create policy "View chat members"
on public.chat_members for select to authenticated
using (public.is_chat_member(chat_id));

drop policy if exists "Join chat" on public.chat_members;
create policy "Join chat"
on public.chat_members for insert to authenticated
with check (
  user_id = auth.uid()
  or public.is_chat_member(chat_id)
);

drop policy if exists "Read chat messages" on public.messages;
create policy "Read chat messages"
on public.messages for select to authenticated
using (public.is_chat_member(chat_id));

drop policy if exists "Send chat messages" on public.messages;
create policy "Send chat messages"
on public.messages for insert to authenticated
with check (
  sender_id = auth.uid()
  and public.is_chat_member(chat_id)
);
