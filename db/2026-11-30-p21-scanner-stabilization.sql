begin;

create or replace function public.ensure_event_scanner_code(p_event_id uuid)
returns json
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text;
begin
  select e.scanner_code into v_code
  from public.events e
  join public.clients c on c.id = e.client_id
  where e.id = p_event_id and c.user_id = auth.uid()
  for update of e;

  if not found then
    return json_build_object('success', false, 'message', 'Acara tidak ditemukan.');
  end if;

  if v_code is null then
    return public.events_rotate_scanner_code(p_event_id);
  end if;

  return json_build_object('success', true, 'event_id', p_event_id, 'code', v_code);
end;
$$;

revoke execute on function public.ensure_event_scanner_code(uuid) from public, anon, authenticated;
grant execute on function public.ensure_event_scanner_code(uuid) to authenticated;

create or replace function public.scanner_check_in(p_code text, p_input text)
returns json
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event_id uuid;
  v_input text := lower(btrim(coalesce(p_input, '')));
  v_guest record;
  v_checked_in_at timestamptz;
  v_details jsonb;
begin
  select e.id into v_event_id
  from public.events e
  where e.scanner_code = btrim(coalesce(p_code, ''))
  for share of e;

  if not found then
    return json_build_object('success', false, 'message', 'Kode akses tidak valid atau sudah diganti.');
  end if;

  if v_input = '' then
    return json_build_object('success', false, 'message', 'Kode tiket kosong.');
  end if;

  -- Referensi tamu dari daftar lama tetap dikenali setelah tiket dibuat.
  select g.id, g.group_name, g.category, g.max_pax, g.session, g.invitation_token,
         r.status as rsvp_status, r.pax_confirmed
  into v_guest
  from public.guests g
  left join public.tickets t on t.guest_id = g.id
  left join public.rsvps r on r.guest_id = g.id
  where g.event_id = v_event_id
    and (t.id::text = v_input or lower(t.ticket_token) = v_input
         or g.id::text = v_input or lower(g.invitation_token) = v_input)
  limit 1
  for update of g;

  if not found then
    return json_build_object('success', false, 'message', 'Tiket tidak terdaftar pada acara ini.');
  end if;

  v_details := jsonb_build_object(
    'group_name', v_guest.group_name,
    'category', coalesce(v_guest.category, 'Umum'),
    'max_pax', v_guest.max_pax,
    'pax_confirmed', coalesce(v_guest.pax_confirmed, v_guest.max_pax),
    'rsvp_status', coalesce(v_guest.rsvp_status, 'pending'),
    'session', v_guest.session
  );

  insert into public.tickets as t (guest_id, ticket_token, is_checked_in, checked_in_at)
  values (v_guest.id, v_guest.invitation_token, true, clock_timestamp())
  on conflict (guest_id) do update
    set is_checked_in = true, checked_in_at = excluded.checked_in_at
    where not coalesce(t.is_checked_in, false);

  if not found then
    select t.checked_in_at into v_checked_in_at
    from public.tickets t where t.guest_id = v_guest.id;

    return json_build_object(
      'success', false,
      'already_checked_in', true,
      'message', case when v_checked_in_at is null then 'Tiket sudah digunakan.'
        else 'Tiket sudah digunakan pada ' || to_char(v_checked_in_at at time zone 'Asia/Jakarta', 'HH24:MI') || ' WIB.' end,
      'guest', v_details || jsonb_build_object('checked_in_at', v_checked_in_at)
    );
  end if;

  update public.guests set is_checked_in = true where id = v_guest.id;

  return json_build_object('success', true, 'message', 'Check-in berhasil.', 'guest', v_details);
end;
$$;

revoke execute on function public.scanner_check_in(text, text) from public, anon, authenticated;
grant execute on function public.scanner_check_in(text, text) to anon, authenticated;

commit;
