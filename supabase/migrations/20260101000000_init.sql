create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default '',
  avatar_url text,
  bio text not null default '',
  links jsonb not null default '{}'::jsonb,
  skills text[] not null default '{}',
  role text not null default 'participant' check (role in ('participant', 'jury', 'moderator', 'admin')),
  privacy jsonb not null default '{"profile":true,"projects":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  theme text not null default '',
  visual_url text,
  rules jsonb not null default '[]'::jsonb,
  criteria jsonb not null default '[]'::jsonb,
  prizes jsonb not null default '[]'::jsonb,
  faq jsonb not null default '[]'::jsonb,
  capacity integer,
  eligibility jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'upcoming', 'registrations_open', 'in_progress', 'evaluating', 'finished', 'archived')),
  registration_opens_at timestamptz not null,
  starts_at timestamptz not null,
  submission_deadline timestamptz not null,
  evaluation_starts_at timestamptz not null,
  evaluation_ends_at timestamptz not null,
  results_announced_at timestamptz,
  timezone text not null default 'UTC',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (registration_opens_at < starts_at),
  check (starts_at <= submission_deadline),
  check (submission_deadline <= evaluation_starts_at),
  check (evaluation_starts_at <= evaluation_ends_at)
);

create table public.challenge_settings (
  challenge_id uuid primary key references public.challenges(id) on delete cascade,
  min_team_members integer not null default 1 check (min_team_members >= 1),
  max_team_members integer not null default 4 check (max_team_members >= 1),
  allow_individual boolean not null default true,
  max_projects_per_participant integer not null default 1 check (max_projects_per_participant >= 1),
  allow_edit_before_close boolean not null default true,
  allow_member_removal boolean not null default true,
  project_visibility_before text not null default 'hidden' check (project_visibility_before in ('hidden', 'visible')),
  project_visibility_after text not null default 'visible' check (project_visibility_after in ('hidden', 'visible')),
  evaluation_mode text not null default 'jury' check (evaluation_mode in ('jury', 'community', 'hybrid', 'none')),
  check (min_team_members <= max_team_members)
);

create table public.challenge_registrations (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'registered' check (status in ('registered', 'team', 'withdrawn', 'disqualified')),
  registered_at timestamptz not null default now(),
  unique (challenge_id, user_id)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  name text not null,
  slug text not null,
  description text not null default '',
  logo_url text,
  captain_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (challenge_id, slug),
  unique (id, challenge_id)
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  team_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('captain', 'member')),
  joined_at timestamptz not null default now(),
  unique (challenge_id, user_id),
  unique (team_id, user_id),
  foreign key (team_id, challenge_id) references public.teams(id, challenge_id) on delete cascade
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null,
  team_id uuid not null,
  email text not null,
  user_id uuid references public.profiles(id),
  role text not null default 'member' check (role in ('captain', 'member')),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'expired', 'cancelled')),
  expires_at timestamptz not null,
  invited_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (team_id, email),
  foreign key (team_id, challenge_id) references public.teams(id, challenge_id) on delete cascade
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  team_id uuid,
  user_id uuid references public.profiles(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  title text not null,
  slug text not null,
  slogan text not null default '',
  description text not null default '',
  problem text not null default '',
  solution text not null default '',
  features jsonb not null default '[]'::jsonb,
  technologies text[] not null default '{}',
  media jsonb not null default '[]'::jsonb,
  demo_url text,
  source_url text,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'in_review', 'accepted', 'rejected', 'withdrawn')),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (challenge_id, slug),
  check ((team_id is null and user_id is not null) or (team_id is not null and user_id is null)),
  foreign key (team_id, challenge_id) references public.teams(id, challenge_id) on delete cascade
);

create table public.project_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version integer not null check (version >= 1),
  payload jsonb not null,
  status text not null,
  submitted_at timestamptz not null default now(),
  created_by uuid not null references public.profiles(id),
  unique (project_id, version)
);

create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  evaluator_id uuid not null references public.profiles(id),
  criteria jsonb not null default '{}'::jsonb,
  score numeric not null check (score >= 0 and score <= 100),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (project_id, evaluator_id)
);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  voter_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (project_id, voter_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id),
  resource_type text not null check (resource_type in ('profile', 'project', 'comment', 'vote')),
  resource_id uuid not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved', 'dismissed')),
  assigned_to uuid references public.profiles(id),
  internal_note text not null default '',
  action_taken text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid references public.challenges(id) on delete cascade,
  title text not null,
  body text not null,
  published_at timestamptz not null default now(),
  created_by uuid references public.profiles(id)
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id),
  action text not null,
  resource_type text not null,
  resource_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index challenges_status_idx on public.challenges(status);
create index challenges_dates_idx on public.challenges(starts_at, submission_deadline);
create index team_members_user_idx on public.team_members(user_id);
create index team_members_team_idx on public.team_members(team_id);
create index projects_challenge_idx on public.projects(challenge_id, status);
create index projects_status_idx on public.projects(status);
create index votes_project_idx on public.votes(project_id);
create index notifications_user_idx on public.notifications(user_id, read_at);
create index reports_status_idx on public.reports(status);
create index audit_logs_resource_idx on public.audit_logs(resource_type, resource_id);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'moderator')
  );
$$;

create or replace function public.is_jury()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'jury')
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), split_part(new.email, '@', 1)),
    coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.register_for_challenge(p_challenge_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_challenge public.challenges;
  v_settings public.challenge_settings;
  v_registration_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into v_challenge from public.challenges where id = p_challenge_id;
  if not found then
    raise exception 'Challenge not found';
  end if;
  select * into v_settings from public.challenge_settings where challenge_id = p_challenge_id;
  if now() < v_challenge.registration_opens_at or now() >= v_challenge.starts_at then
    raise exception 'Registration is closed';
  end if;
  if not v_settings.allow_individual and not exists (
    select 1 from public.teams where challenge_id = p_challenge_id and captain_id = auth.uid()
  ) then
    raise exception 'Individual participation is disabled';
  end if;
  insert into public.challenge_registrations (challenge_id, user_id)
  values (p_challenge_id, auth.uid())
  on conflict (challenge_id, user_id) do nothing
  returning id into v_registration_id;
  if v_registration_id is null then
    select id into v_registration_id from public.challenge_registrations
    where challenge_id = p_challenge_id and user_id = auth.uid();
  end if;
  return v_registration_id;
end;
$$;

create or replace function public.create_team(
  p_challenge_id uuid,
  p_name text,
  p_slug text,
  p_description text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_challenge public.challenges;
  v_settings public.challenge_settings;
  v_team_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into v_challenge from public.challenges where id = p_challenge_id;
  if not found then
    raise exception 'Challenge not found';
  end if;
  select * into v_settings from public.challenge_settings where challenge_id = p_challenge_id;
  if now() < v_challenge.registration_opens_at or now() >= v_challenge.starts_at then
    raise exception 'Registration is closed';
  end if;
  if exists (
    select 1 from public.team_members
    where challenge_id = p_challenge_id and user_id = auth.uid()
  ) then
    raise exception 'Already a member of a team for this challenge';
  end if;
  insert into public.challenge_registrations (challenge_id, user_id, status)
  values (p_challenge_id, auth.uid(), 'team')
  on conflict (challenge_id, user_id) do update set status = 'team';
  insert into public.teams (challenge_id, name, slug, description, captain_id)
  values (p_challenge_id, p_name, p_slug, p_description, auth.uid())
  returning id into v_team_id;
  insert into public.team_members (challenge_id, team_id, user_id, role)
  values (p_challenge_id, v_team_id, auth.uid(), 'captain');
  return v_team_id;
end;
$$;

create or replace function public.accept_invitation(p_invitation_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invitation public.invitations;
  v_team public.teams;
  v_settings public.challenge_settings;
  v_member_count integer;
  v_member_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into v_invitation from public.invitations where id = p_invitation_id for update;
  if not found then
    raise exception 'Invitation not found';
  end if;
  if v_invitation.user_id is not null and v_invitation.user_id <> auth.uid() then
    raise exception 'Invitation belongs to another user';
  end if;
  if v_invitation.user_id is null and v_invitation.email <> auth.jwt() ->> 'email' then
    raise exception 'Invitation belongs to another email';
  end if;
  if v_invitation.status <> 'pending' or v_invitation.expires_at <= now() then
    raise exception 'Invitation is not active';
  end if;
  select * into v_team from public.teams where id = v_invitation.team_id;
  select * into v_settings from public.challenge_settings where challenge_id = v_team.challenge_id;
  if exists (
    select 1 from public.team_members
    where challenge_id = v_team.challenge_id and user_id = auth.uid()
  ) then
    raise exception 'Already a member of a team for this challenge';
  end if;
  select count(*) into v_member_count from public.team_members where team_id = v_team.id;
  if v_member_count >= v_settings.max_team_members then
    raise exception 'Team is full';
  end if;
  insert into public.team_members (challenge_id, team_id, user_id, role)
  values (v_team.challenge_id, v_team.id, auth.uid(), v_invitation.role)
  returning id into v_member_id;
  insert into public.challenge_registrations (challenge_id, user_id, status)
  values (v_team.challenge_id, auth.uid(), 'team')
  on conflict (challenge_id, user_id) do update set status = 'team';
  update public.invitations
  set status = 'accepted', user_id = auth.uid()
  where id = p_invitation_id;
  return v_member_id;
end;
$$;

create or replace function public.leave_team(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member public.team_members;
  v_settings public.challenge_settings;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into v_member from public.team_members where team_id = p_team_id and user_id = auth.uid();
  if not found then
    raise exception 'Membership not found';
  end if;
  if v_member.role = 'captain' then
    raise exception 'Captain cannot leave the team';
  end if;
  select * into v_settings from public.challenge_settings where challenge_id = v_member.challenge_id;
  if not v_settings.allow_member_removal then
    raise exception 'Member removal is disabled';
  end if;
  delete from public.team_members where id = v_member.id;
end;
$$;

create or replace function public.cast_vote(p_project_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.projects;
  v_challenge public.challenges;
  v_settings public.challenge_settings;
  v_vote_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into v_project from public.projects where id = p_project_id;
  if not found then
    raise exception 'Project not found';
  end if;
  select * into v_challenge from public.challenges where id = v_project.challenge_id;
  select * into v_settings from public.challenge_settings where challenge_id = v_project.challenge_id;
  if v_settings.evaluation_mode not in ('community', 'hybrid') then
    raise exception 'Community voting is disabled';
  end if;
  if now() < v_challenge.evaluation_starts_at or now() > v_challenge.evaluation_ends_at then
    raise exception 'Voting period is closed';
  end if;
  if v_project.status not in ('submitted', 'in_review') then
    raise exception 'Project is not open for voting';
  end if;
  if v_project.user_id = auth.uid() or exists (
    select 1 from public.team_members
    where team_id = v_project.team_id and user_id = auth.uid()
  ) then
    raise exception 'Conflict of interest';
  end if;
  insert into public.votes (project_id, voter_id)
  values (p_project_id, auth.uid())
  on conflict (project_id, voter_id) do nothing
  returning id into v_vote_id;
  if v_vote_id is null then
    raise exception 'Vote already exists';
  end if;
  return v_vote_id;
end;
$$;

create or replace function public.evaluate_project(
  p_project_id uuid,
  p_criteria jsonb,
  p_score numeric,
  p_comment text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.projects;
  v_challenge public.challenges;
  v_evaluation_id uuid;
begin
  if not public.is_jury() then
    raise exception 'Jury access required';
  end if;
  select * into v_project from public.projects where id = p_project_id;
  if not found then
    raise exception 'Project not found';
  end if;
  select * into v_challenge from public.challenges where id = v_project.challenge_id;
  if now() < v_challenge.evaluation_starts_at or now() > v_challenge.evaluation_ends_at then
    raise exception 'Evaluation period is closed';
  end if;
  if v_project.status not in ('submitted', 'in_review') then
    raise exception 'Project is not open for evaluation';
  end if;
  insert into public.evaluations (project_id, evaluator_id, criteria, score, comment)
  values (p_project_id, auth.uid(), p_criteria, p_score, p_comment)
  on conflict (project_id, evaluator_id) do update
  set criteria = excluded.criteria, score = excluded.score, comment = excluded.comment, created_at = now()
  returning id into v_evaluation_id;
  return v_evaluation_id;
end;
$$;

create or replace function public.submit_project(p_project_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.projects;
  v_challenge public.challenges;
  v_settings public.challenge_settings;
  v_project_count integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into v_project from public.projects where id = p_project_id;
  if not found then
    raise exception 'Project not found';
  end if;
  if v_project.created_by <> auth.uid() then
    raise exception 'Project owner required';
  end if;
  select * into v_challenge from public.challenges where id = v_project.challenge_id;
  select * into v_settings from public.challenge_settings where challenge_id = v_project.challenge_id;
  if now() > v_challenge.submission_deadline then
    raise exception 'Submission deadline passed';
  end if;
  if v_project.status <> 'draft' and not v_settings.allow_edit_before_close then
    raise exception 'Editing submissions is disabled';
  end if;
  select count(*) into v_project_count from public.projects
  where challenge_id = v_project.challenge_id and created_by = auth.uid() and status <> 'withdrawn';
  if v_project.status = 'draft' and v_project_count > v_settings.max_projects_per_participant then
    raise exception 'Project limit reached';
  end if;
  update public.projects
  set status = 'submitted', submitted_at = now(), updated_at = now()
  where id = p_project_id
  returning * into v_project;
  insert into public.project_versions (project_id, version, payload, status, created_by)
  values (
    p_project_id,
    coalesce((select max(version) from public.project_versions where project_id = p_project_id), 0) + 1,
    to_jsonb(v_project),
    'submitted',
    auth.uid()
  );
  return v_project.id;
end;
$$;

create or replace function public.review_project(
  p_project_id uuid,
  p_status text,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project public.projects;
begin
  if not public.is_moderator() then
    raise exception 'Moderator access required';
  end if;
  if p_status not in ('in_review', 'accepted', 'rejected') then
    raise exception 'Invalid review status';
  end if;
  update public.projects
  set status = p_status, updated_at = now()
  where id = p_project_id
  returning * into v_project;
  if not found then
    raise exception 'Project not found';
  end if;
  insert into public.audit_logs (actor_id, action, resource_type, resource_id, metadata)
  values (auth.uid(), 'project.reviewed', 'project', p_project_id, jsonb_build_object('status', p_status, 'note', p_note));
  return v_project.id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_settings enable row level security;
alter table public.challenge_registrations enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.invitations enable row level security;
alter table public.projects enable row level security;
alter table public.project_versions enable row level security;
alter table public.evaluations enable row level security;
alter table public.votes enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.announcements enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles are viewable by everyone" on public.profiles for select using (true);
create policy "users can insert their profile" on public.profiles for insert with check (auth.uid() = id);
create policy "users can update their profile" on public.profiles for update using (auth.uid() = id or public.is_admin());
create policy "challenges are viewable by everyone" on public.challenges for select using (true);
create policy "admins manage challenges" on public.challenges for all using (public.is_admin()) with check (public.is_admin());
create policy "settings are viewable by everyone" on public.challenge_settings for select using (true);
create policy "admins manage settings" on public.challenge_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "registrations are viewable by owner or admin" on public.challenge_registrations for select using (auth.uid() = user_id or public.is_admin());
create policy "teams are viewable by everyone" on public.teams for select using (true);
create policy "admins manage teams" on public.teams for all using (public.is_admin()) with check (public.is_admin());
create policy "team members are viewable by everyone" on public.team_members for select using (true);
create policy "admins manage team members" on public.team_members for all using (public.is_admin()) with check (public.is_admin());
create policy "invitations are viewable by participants" on public.invitations for select using (
  auth.uid() = user_id or auth.uid() = invited_by or public.is_admin() or email = auth.jwt() ->> 'email'
);
create policy "captains can invite" on public.invitations for insert with check (
  auth.uid() = invited_by and exists (
    select 1 from public.teams t where t.id = invitations.team_id and t.captain_id = auth.uid()
  )
);
create policy "projects are viewable when public or owned" on public.projects for select using (
  status <> 'draft' or auth.uid() = user_id or auth.uid() = created_by or public.is_admin() or exists (
    select 1 from public.team_members tm where tm.team_id = projects.team_id and tm.user_id = auth.uid()
  )
);
create policy "participants can create projects" on public.projects for insert with check (
  auth.uid() = created_by and (
    auth.uid() = user_id or exists (
      select 1 from public.team_members tm where tm.team_id = projects.team_id and tm.user_id = auth.uid()
    )
  )
);
create policy "owners and admins can update projects" on public.projects for update using (
  auth.uid() = created_by or public.is_admin()
);
create policy "project versions are viewable with project" on public.project_versions for select using (
  exists (select 1 from public.projects p where p.id = project_versions.project_id)
);
create policy "project owners can add versions" on public.project_versions for insert with check (
  auth.uid() = created_by and exists (
    select 1 from public.projects p where p.id = project_versions.project_id and p.created_by = auth.uid()
  )
);
create policy "jury can view evaluations" on public.evaluations for select using (
  auth.uid() = evaluator_id or public.is_jury() or public.is_admin()
);
create policy "votes are viewable by everyone" on public.votes for select using (true);
create policy "reports are viewable by reporter or moderator" on public.reports for select using (
  auth.uid() = reporter_id or public.is_moderator()
);
create policy "users can create reports" on public.reports for insert with check (auth.uid() = reporter_id);
create policy "moderators can update reports" on public.reports for update using (public.is_moderator()) with check (public.is_moderator());
create policy "notifications are viewable by owner" on public.notifications for select using (auth.uid() = user_id);
create policy "users can update their notifications" on public.notifications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "announcements are viewable by everyone" on public.announcements for select using (true);
create policy "admins manage announcements" on public.announcements for all using (public.is_admin()) with check (public.is_admin());
create policy "audit logs are viewable by admins" on public.audit_logs for select using (public.is_admin());

revoke execute on function public.register_for_challenge(uuid) from anon;
revoke execute on function public.create_team(uuid, text, text, text) from anon;
revoke execute on function public.accept_invitation(uuid) from anon;
revoke execute on function public.leave_team(uuid) from anon;
revoke execute on function public.cast_vote(uuid) from anon;
revoke execute on function public.evaluate_project(uuid, jsonb, numeric, text) from anon;
revoke execute on function public.submit_project(uuid) from anon;
revoke execute on function public.review_project(uuid, text, text) from anon;
grant execute on function public.register_for_challenge(uuid) to authenticated;
grant execute on function public.create_team(uuid, text, text, text) to authenticated;
grant execute on function public.accept_invitation(uuid) to authenticated;
grant execute on function public.leave_team(uuid) to authenticated;
grant execute on function public.cast_vote(uuid) to authenticated;
grant execute on function public.evaluate_project(uuid, jsonb, numeric, text) to authenticated;
grant execute on function public.submit_project(uuid) to authenticated;
grant execute on function public.review_project(uuid, text, text) to authenticated;

insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', false)
on conflict (id) do nothing;

create policy "owners can upload project media" on storage.objects for insert to authenticated with check (
  bucket_id = 'project-media' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "owners can read project media" on storage.objects for select to authenticated using (
  bucket_id = 'project-media' and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "moderators can read project media" on storage.objects for select to authenticated using (
  bucket_id = 'project-media' and public.is_moderator()
);

create or replace function public.initialize_challenge_settings()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.challenge_settings (challenge_id) values (new.id);
  return new;
end;
$$;

drop trigger if exists on_challenge_created on public.challenges;
create trigger on_challenge_created
after insert on public.challenges
for each row execute procedure public.initialize_challenge_settings();

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;
  if new.role <> old.role and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end;
$$;

drop trigger if exists on_profile_update on public.profiles;
create trigger on_profile_update
before update on public.profiles
for each row execute procedure public.protect_profile_role();

create or replace function public.protect_project_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;
  if new.challenge_id <> old.challenge_id or new.created_by <> old.created_by then
    raise exception 'Project ownership cannot be changed';
  end if;
  if new.status <> old.status and new.status in ('in_review', 'accepted', 'rejected') and not public.is_moderator() then
    raise exception 'Moderator review required';
  end if;
  return new;
end;
$$;

drop trigger if exists on_project_update on public.projects;
create trigger on_project_update
before update on public.projects
for each row execute procedure public.protect_project_status();

drop policy if exists "invitation participants can update" on public.invitations;

create or replace function public.respond_to_invitation(p_invitation_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invitation public.invitations;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_status not in ('declined', 'cancelled') then
    raise exception 'Invalid invitation response';
  end if;
  select * into v_invitation from public.invitations where id = p_invitation_id;
  if not found then
    raise exception 'Invitation not found';
  end if;
  if p_status = 'declined' and not (
    v_invitation.user_id = auth.uid() or
    (v_invitation.user_id is null and v_invitation.email = auth.jwt() ->> 'email')
  ) then
    raise exception 'Invitation belongs to another user';
  end if;
  if p_status = 'cancelled' and v_invitation.invited_by <> auth.uid() then
    raise exception 'Only the captain can cancel this invitation';
  end if;
  update public.invitations set status = p_status where id = p_invitation_id;
end;
$$;

create or replace function public.remove_team_member(p_team_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_team public.teams;
  v_member public.team_members;
  v_settings public.challenge_settings;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  select * into v_team from public.teams where id = p_team_id;
  if not found then
    raise exception 'Team not found';
  end if;
  if v_team.captain_id <> auth.uid() and not public.is_admin() then
    raise exception 'Captain or admin access required';
  end if;
  select * into v_member from public.team_members
  where team_id = p_team_id and user_id = p_user_id;
  if not found then
    raise exception 'Membership not found';
  end if;
  if v_member.role = 'captain' then
    raise exception 'Captain cannot be removed';
  end if;
  select * into v_settings from public.challenge_settings where challenge_id = v_team.challenge_id;
  if not v_settings.allow_member_removal and not public.is_admin() then
    raise exception 'Member removal is disabled';
  end if;
  delete from public.team_members where id = v_member.id;
  insert into public.audit_logs (actor_id, action, resource_type, resource_id, metadata)
  values (auth.uid(), 'team.member_removed', 'team', p_team_id, jsonb_build_object('user_id', p_user_id));
end;
$$;

create policy "captains can update their team" on public.teams for update using (
  captain_id = auth.uid()
) with check (
  captain_id = auth.uid()
);

revoke execute on function public.respond_to_invitation(uuid, text) from anon;
revoke execute on function public.remove_team_member(uuid, uuid) from anon;
grant execute on function public.respond_to_invitation(uuid, text) to authenticated;
grant execute on function public.remove_team_member(uuid, uuid) to authenticated;
