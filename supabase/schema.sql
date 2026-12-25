-- Jalankan di Supabase Dashboard -> SQL Editor. Aman dijalankan ulang.

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  period_month int not null check (period_month between 1 and 12),
  period_year int not null check (period_year between 2020 and 2100),
  respondent_name text not null,
  phone text not null,
  job_title text not null,
  province text not null,
  city text not null,
  facility_type text not null check (
    facility_type in (
      'klinik_pratama',
      'praktik_mandiri_dokter',
      'praktik_mandiri_bidan',
      'praktik_mandiri_perawat',
      'lainnya'
    )
  ),
  facility_type_other text,
  facility_name text not null,
  dfo_registered boolean not null,
  dfo_code text,
  has_pks boolean not null,
  pks_programs text[] not null default '{}',
  reports_screening boolean not null,
  screening_programs text[] not null default '{}',
  reports_management boolean not null,
  management_programs text[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint submissions_dfo_code_check check (
    (dfo_registered and dfo_code ~ '^[0-9]{11}$')
    or (not dfo_registered and dfo_code is null)
  ),
  constraint submissions_facility_other_check check (
    (facility_type = 'lainnya' and facility_type_other is not null and btrim(facility_type_other) <> '')
    or (facility_type <> 'lainnya' and facility_type_other is null)
  ),
  constraint submissions_pks_programs_check check (has_pks or cardinality(pks_programs) = 0),
  constraint submissions_screening_programs_check check (reports_screening or cardinality(screening_programs) = 0),
  constraint submissions_management_programs_check check (reports_management or cardinality(management_programs) = 0)
);

create unique index if not exists submissions_period_facility_unique
  on public.submissions (period_year, period_month, lower(btrim(facility_name)));

create index if not exists submissions_period_idx
  on public.submissions (period_year desc, period_month desc);

create table if not exists public.patients (
  id bigint generated always as identity primary key,
  submission_id uuid not null references public.submissions(id) on delete cascade,
  indicator text not null check (
    indicator in ('ht', 'dm', 'tb', 'odhiv', 'anc', 'imunisasi', 'malaria', 'ckg')
  ),
  patient_name text not null,
  age int not null check (age between 0 and 150),
  age_unit text not null check (age_unit in ('tahun', 'bulan')),
  address text not null,
  created_at timestamptz not null default now()
);

create index if not exists patients_submission_idx
  on public.patients (submission_id);

-- RLS aktif tanpa policy: anon & authenticated tidak bisa membaca/menulis langsung.
-- Semua akses data lewat server (service_role).
alter table public.submissions enable row level security;
alter table public.patients enable row level security;

revoke all on public.submissions from anon, authenticated;
revoke all on public.patients from anon, authenticated;
grant select, insert, update, delete on public.submissions to service_role;
grant select, insert, update, delete on public.patients to service_role;
grant usage, select on sequence public.patients_id_seq to service_role;

-- Rekap jumlah pasien per indikator untuk halaman admin.
create or replace view public.submission_indicator_counts
with (security_invoker = true) as
select
  submission_id,
  count(*) filter (where indicator = 'ht')::int as ht,
  count(*) filter (where indicator = 'dm')::int as dm,
  count(*) filter (where indicator = 'tb')::int as tb,
  count(*) filter (where indicator = 'odhiv')::int as odhiv,
  count(*) filter (where indicator = 'anc')::int as anc,
  count(*) filter (where indicator = 'imunisasi')::int as imunisasi,
  count(*) filter (where indicator = 'malaria')::int as malaria,
  count(*) filter (where indicator = 'ckg')::int as ckg,
  count(*)::int as total
from public.patients
group by submission_id;

revoke all on public.submission_indicator_counts from anon, authenticated;
grant select on public.submission_indicator_counts to service_role;

-- Menyimpan laporan beserta seluruh pasiennya dalam satu transaksi.
-- Jika satu baris saja gagal, tidak ada data yang tersimpan.
create or replace function public.submit_report(p_submission jsonb, p_patients jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.submissions (
    period_month, period_year, respondent_name, phone, job_title, province, city,
    facility_type, facility_type_other, facility_name, dfo_registered, dfo_code,
    has_pks, pks_programs, reports_screening, screening_programs,
    reports_management, management_programs
  )
  select
    s.period_month, s.period_year, s.respondent_name, s.phone, s.job_title, s.province, s.city,
    s.facility_type, s.facility_type_other, s.facility_name, s.dfo_registered, s.dfo_code,
    s.has_pks, s.pks_programs, s.reports_screening, s.screening_programs,
    s.reports_management, s.management_programs
  from jsonb_populate_record(null::public.submissions, p_submission) as s
  returning id into v_id;

  insert into public.patients (submission_id, indicator, patient_name, age, age_unit, address)
  select v_id, p.indicator, p.patient_name, p.age, p.age_unit, p.address
  from jsonb_array_elements(p_patients) with ordinality as item(value, position)
  cross join lateral jsonb_populate_record(null::public.patients, item.value) as p
  order by item.position;

  return v_id;
end;
$$;

revoke all on function public.submit_report(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.submit_report(jsonb, jsonb) to service_role;
