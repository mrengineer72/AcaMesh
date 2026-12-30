create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  research_question text not null,
  visibility text not null default 'private' check (visibility in ('private', 'shared')),
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  inviter_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  token uuid not null unique default gen_random_uuid(),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'cancelled')),
  accepted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

alter table public.workspaces enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.workspace_members enable row level security;

drop policy if exists "workspace owners and members can read workspaces" on public.workspaces;
create policy "workspace owners and members can read workspaces"
on public.workspaces for select to authenticated
using (
  owner_id = auth.uid()
  or exists (select 1 from public.workspace_members m where m.workspace_id = id and m.user_id = auth.uid())
);

drop policy if exists "users can create their own workspaces" on public.workspaces;
create policy "users can create their own workspaces"
on public.workspaces for insert to authenticated
with check (owner_id = auth.uid());

drop policy if exists "workspace owners can delete workspaces" on public.workspaces;
create policy "workspace owners can delete workspaces"
on public.workspaces for delete to authenticated
using (owner_id = auth.uid());

drop policy if exists "workspace owners can manage invites" on public.workspace_invites;
create policy "workspace owners can manage invites"
on public.workspace_invites for all to authenticated
using (inviter_id = auth.uid())
with check (
  inviter_id = auth.uid()
  and exists (
    select 1 from public.workspaces w
    where w.id = workspace_invites.workspace_id and w.owner_id = auth.uid()
  )
);

drop policy if exists "invitees can read their own invites" on public.workspace_invites;
create policy "invitees can read their own invites"
on public.workspace_invites for select to authenticated
using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

drop policy if exists "members can read their memberships" on public.workspace_members;
create policy "members can read their memberships"
on public.workspace_members for select to authenticated
using (user_id = auth.uid());

create or replace function public.accept_workspace_invite(invite_token uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  invite_row public.workspace_invites;
begin
  -- Only honour invites that were created by the workspace owner.
  select i.* into invite_row
  from public.workspace_invites i
  join public.workspaces w on w.id = i.workspace_id and w.owner_id = i.inviter_id
  where i.token = invite_token
    and i.status = 'pending'
    and lower(i.email) = lower(coalesce(auth.jwt() ->> 'email', ''));

  if invite_row.id is null then
    raise exception 'Invite not found or email does not match';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (invite_row.workspace_id, auth.uid(), 'member')
  on conflict (workspace_id, user_id) do nothing;

  update public.workspace_invites
  set status = 'accepted', accepted_by = auth.uid()
  where id = invite_row.id;

  return invite_row.workspace_id;
end;
$$;

grant execute on function public.accept_workspace_invite(uuid) to authenticated;

create table if not exists public.site_admins (
  email text primary key,
  created_at timestamptz not null default now()
);

insert into public.site_admins (email)
values ('gokhandogan478@gmail.com')
on conflict (email) do nothing;

create or replace function public.is_site_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.site_admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

grant execute on function public.is_site_admin() to authenticated;

create table if not exists public.research_submissions (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid not null references auth.users(id) on delete cascade,
  title text not null,
  doi text,
  source_url text,
  open_access_url text,
  abstract text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_note text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.site_admins enable row level security;
alter table public.research_submissions enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.site_admins to authenticated;
grant select, insert, update, delete on public.research_submissions to authenticated;
grant select on public.research_submissions to anon;

drop policy if exists "admins can read admin records" on public.site_admins;
create policy "admins can read admin records"
on public.site_admins for select to authenticated
using (public.is_site_admin());

drop policy if exists "authenticated users can submit research" on public.research_submissions;
create policy "authenticated users can submit research"
on public.research_submissions for insert to authenticated
with check (
  submitted_by = auth.uid()
  and status = 'pending'
  and reviewer_note is null
  and reviewed_by is null
  and reviewed_at is null
);

drop policy if exists "submitters can read their submissions" on public.research_submissions;
create policy "submitters can read their submissions"
on public.research_submissions for select to authenticated
using (submitted_by = auth.uid());

drop policy if exists "admins can read all submissions" on public.research_submissions;
create policy "admins can read all submissions"
on public.research_submissions for select to authenticated
using (public.is_site_admin());

drop policy if exists "anyone can read approved research" on public.research_submissions;
create policy "anyone can read approved research"
on public.research_submissions for select to anon, authenticated
using (status = 'approved');

drop policy if exists "admins can manage research submissions" on public.research_submissions;
create policy "admins can manage research submissions"
on public.research_submissions for update to authenticated
using (public.is_site_admin())
with check (public.is_site_admin());

drop policy if exists "admins can delete research submissions" on public.research_submissions;
create policy "admins can delete research submissions"
on public.research_submissions for delete to authenticated
using (public.is_site_admin());

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  submitted_by uuid references auth.users(id) on delete set null,
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (char_length(trim(email)) between 5 and 320),
  subject text not null check (char_length(trim(subject)) between 2 and 120),
  message text not null check (char_length(trim(message)) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.support_messages enable row level security;

grant insert on public.support_messages to anon, authenticated;
grant select, update, delete on public.support_messages to authenticated;

drop policy if exists "anyone can send support messages" on public.support_messages;
create policy "anyone can send support messages"
on public.support_messages for insert to anon, authenticated
with check (submitted_by is null or submitted_by = auth.uid());

drop policy if exists "admins can read support messages" on public.support_messages;
create policy "admins can read support messages"
on public.support_messages for select to authenticated
using (public.is_site_admin());

drop policy if exists "admins can update support messages" on public.support_messages;
create policy "admins can update support messages"
on public.support_messages for update to authenticated
using (public.is_site_admin())
with check (public.is_site_admin());

drop policy if exists "admins can delete support messages" on public.support_messages;
create policy "admins can delete support messages"
on public.support_messages for delete to authenticated
using (public.is_site_admin());
