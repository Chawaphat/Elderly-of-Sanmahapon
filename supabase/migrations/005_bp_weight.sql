-- ============================================================================
-- Migration 005 — เพิ่ม "บันทึกความดัน" (เก็บได้หลายวัน) และ "น้ำหนัก"
--
-- รันต่อจาก 004 · รันซ้ำได้
-- - bp_records: jsonb array ของ {date: 'YYYY-MM-DD', sys, dia, pulse}
-- - ถ้าเคยรันเวอร์ชันเก่าที่มี column bp_date/bp_sys/bp_dia/bp_pulse จะย้ายค่าเข้า bp_records แล้วลบ column เดิม
-- - ซ่อนจากบุคคลภายนอกได้ด้วย hidden_fields: 'bp_record' และ 'weight'
-- ============================================================================

alter table public.elderly
  add column if not exists bp_records jsonb not null default '[]'::jsonb,
  add column if not exists weight numeric(5,1) check (weight is null or weight > 0);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'elderly' and column_name = 'bp_sys'
  ) then
    update public.elderly
    set bp_records = jsonb_build_array(jsonb_build_object(
      'date', coalesce(bp_date, current_date)::text,
      'sys', bp_sys, 'dia', bp_dia, 'pulse', bp_pulse))
    where bp_records = '[]'::jsonb
      and (bp_sys is not null or bp_dia is not null or bp_pulse is not null);

    alter table public.elderly
      drop column bp_date, drop column bp_sys, drop column bp_dia, drop column bp_pulse;
  end if;
end $$;

create or replace function public.get_elderly_public(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(t) from (
    select
      e.id,
      e.code,
      e.title_prefix,
      e.full_name,
      e.age,
      e.gender,
      e.photo_url,
      e.blood_type,
      e.drug_allergy,
      e.food_allergy,
      e.allergies,
      e.updated_at,
      '{}'::text[] as hidden_fields,

      case when 'birth_date' = any(e.hidden_fields) then null else e.birth_date end as birth_date,
      case when 'marital_status' = any(e.hidden_fields) then null else e.marital_status end as marital_status,

      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_house_no end as registered_house_no,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_moo end as registered_moo,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_subdistrict end as registered_subdistrict,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_district end as registered_district,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_province end as registered_province,
      case when 'registered_address' = any(e.hidden_fields) then null else e.registered_postal_code end as registered_postal_code,

      case when 'current_address' = any(e.hidden_fields) then null else e.current_address_same_as_registered end as current_address_same_as_registered,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_house_no end as current_house_no,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_moo end as current_moo,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_subdistrict end as current_subdistrict,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_district end as current_district,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_province end as current_province,
      case when 'current_address' = any(e.hidden_fields) then null else e.current_postal_code end as current_postal_code,

      case when 'phone' = any(e.hidden_fields) then null else e.phone end as phone,

      case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_name end as emergency_contact_name,
      case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_relation end as emergency_contact_relation,
      case when 'emergency_contact' = any(e.hidden_fields) then null else e.emergency_contact_phone end as emergency_contact_phone,

      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_same_as_emergency_contact end as caregiver_same_as_emergency_contact,
      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_name end as caregiver_name,
      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_relation end as caregiver_relation,
      case when 'caregiver' = any(e.hidden_fields) then null else e.caregiver_phone end as caregiver_phone,

      case when 'disability' = any(e.hidden_fields) then null else e.disability_status end as disability_status,
      case when 'disability' = any(e.hidden_fields) then null else e.disability_type end as disability_type,
      case when 'disability_card' = any(e.hidden_fields) then null else e.has_disability_card end as has_disability_card,
      case when 'disability_card' = any(e.hidden_fields) then null else e.disability_card_type end as disability_card_type,

      case when 'bp_record' = any(e.hidden_fields) then '[]'::jsonb else e.bp_records end as bp_records,
      case when 'weight' = any(e.hidden_fields) then null else e.weight end as weight,
      case when 'chronic_diseases' = any(e.hidden_fields) then '{}'::text[] else e.chronic_diseases end as chronic_diseases,
      case when 'vision_status' = any(e.hidden_fields) then null else e.vision_status end as vision_status,
      case when 'hearing_status' = any(e.hidden_fields) then null else e.hearing_status end as hearing_status,
      case when 'mobility_status' = any(e.hidden_fields) then null else e.mobility_status end as mobility_status,
      case when 'health_group' = any(e.hidden_fields) then null else e.health_group end as health_group,
      case when 'healthcare_rights' = any(e.hidden_fields) then null else e.healthcare_rights end as healthcare_rights,
      case when 'primary_hospital' = any(e.hidden_fields) then null else e.primary_hospital end as primary_hospital,
      case when 'health_conditions' = any(e.hidden_fields) then null else e.health_conditions end as health_conditions,
      case when 'medications' = any(e.hidden_fields) then null else e.medications end as medications,
      case when 'notes' = any(e.hidden_fields) then null else e.notes end as notes,

      case when 'occupation' = any(e.hidden_fields) then null else e.occupation end as occupation,
      case when 'income_source' = any(e.hidden_fields) then '{}'::text[] else e.income_source end as income_source,
      case when 'career_support_need' = any(e.hidden_fields) then null else e.career_support_need end as career_support_need,

      case when 'social_participation' = any(e.hidden_fields) then null else e.social_participation end as social_participation,
      case when 'activities' = any(e.hidden_fields) then '{}'::text[] else e.activities end as activities,
      case when 'group_memberships' = any(e.hidden_fields) then '{}'::text[] else e.group_memberships end as group_memberships,
      case when 'skills' = any(e.hidden_fields) then '{}'::text[] else e.skills end as skills,

      case when 'living_with' = any(e.hidden_fields) then null else e.living_with end as living_with,
      case when 'housing_type' = any(e.hidden_fields) then null else e.housing_type end as housing_type,
      case when 'house_condition' = any(e.hidden_fields) then null else e.house_condition end as house_condition,
      case when 'house_condition' = any(e.hidden_fields) then null else e.house_risk_detail end as house_risk_detail,
      case when 'safety_features' = any(e.hidden_fields) then '{}'::text[] else e.safety_features end as safety_features,
      case when 'accident_history' = any(e.hidden_fields) then null else e.accident_history end as accident_history,

      coalesce((
        select jsonb_agg(elem order by ord)
        from jsonb_array_elements(e.custom_fields) with ordinality as cf(elem, ord)
        where coalesce((elem ->> 'hidden')::boolean, false) = false
      ), '[]'::jsonb) as custom_fields
    from public.elderly e
    where e.id = p_id
  ) t;
$$;

grant execute on function public.get_elderly_public(uuid) to anon, authenticated;
