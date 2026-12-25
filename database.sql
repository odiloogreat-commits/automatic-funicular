create table projects(
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(name)<=60),
  code text not null check (length(code)<=200000),
  primary key(user_id,name));
alter table projects enable row level security;
create policy own on projects for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
grant select,insert,update,delete on projects to authenticated;

create table builds(user_id uuid not null, at timestamptz not null default now());
alter table builds enable row level security;

create function take_build() returns boolean language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then return false; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from builds where user_id=auth.uid() and at>now()-interval '1 day')>=3 then return false; end if;
  insert into builds(user_id) values(auth.uid());
  return true;
end $$;
