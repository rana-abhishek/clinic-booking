-- Clinic booking demo schema. All access is server-side only.
create extension if not exists btree_gist;

create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique,
  phone text unique,
  display_name text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  constraint users_email_or_phone check (email is not null or phone is not null)
);

create table doctors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  speciality text not null,
  initials text not null,
  active boolean not null default true
);

create table services (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references doctors(id) on delete cascade,
  name text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  fee_paise integer not null check (fee_paise >= 0)
);

create table weekly_hours (
  doctor_id uuid not null references doctors(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time time not null,
  lunch_start time,
  lunch_end time,
  primary key (doctor_id, weekday),
  check (end_time > start_time)
);

create table days_off (
  doctor_id uuid not null references doctors(id) on delete cascade,
  date date not null,
  note text,
  primary key (doctor_id, date)
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references users(id) on delete cascade,
  doctor_id uuid not null references doctors(id),
  service_id uuid not null references services(id),
  during tstzrange not null,
  status text not null default 'booked'
    check (status in ('booked', 'completed', 'cancelled', 'no_show')),
  source text not null default 'online'
    check (source in ('online', 'walk_in', 'phone')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The double-booking guard: one doctor cannot have two overlapping live appointments.
  constraint appointments_no_overlap
    exclude using gist (doctor_id with =, during with &&) where (status <> 'cancelled')
);

create index appointments_patient_idx on appointments (patient_id);

create table reminder_log (
  appointment_id uuid not null references appointments(id) on delete cascade,
  kind text not null,
  channel text not null,
  scheduled_for timestamptz not null,
  body text not null
);

-- Lock down public access: RLS on, no policies, no grants for Supabase API roles.
do $$
declare t text;
begin
  foreach t in array array['users','doctors','services','weekly_hours','days_off','appointments','reminder_log']
  loop
    execute format('alter table %I enable row level security', t);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke all on table %I from anon', t);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('revoke all on table %I from authenticated', t);
    end if;
  end loop;
end $$;
