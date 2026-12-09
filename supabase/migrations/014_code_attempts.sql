-- Email code check: koshish ki ginti ek hi atomic UPDATE mein badhti hai (compare se PEHLE).
-- Isse ek saath bheji hazaaron requests bhi 5 se zyada code nahi aazma sakti.
-- status: 'ok' (row mila, ek koshish gin li), 'expired' (row nahi / time khatam), 'locked' (5 koshish ho chuki)
create or replace function public.claim_email_code(p_purpose text, p_email text)
returns table (status text, id uuid, code_hash text, payload jsonb, attempts integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.email_codes;
begin
  update public.email_codes c
     set attempts = c.attempts + 1
   where c.purpose = p_purpose
     and c.email = p_email
     and c.attempts < 5
     and c.expires_at > now()
  returning c.* into v_row;

  if found then
    return query select 'ok'::text, v_row.id, v_row.code_hash, v_row.payload, v_row.attempts;
    return;
  end if;

  select * into v_row from public.email_codes c where c.purpose = p_purpose and c.email = p_email;
  if found and v_row.expires_at > now() then
    return query select 'locked'::text, null::uuid, null::text, null::jsonb, v_row.attempts;
  else
    return query select 'expired'::text, null::uuid, null::text, null::jsonb, 0;
  end if;
end;
$$;

revoke all on function public.claim_email_code(text, text) from public, anon, authenticated;
grant execute on function public.claim_email_code(text, text) to service_role;
