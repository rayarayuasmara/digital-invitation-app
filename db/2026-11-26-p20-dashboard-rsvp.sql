begin;

create or replace function public.get_client_dashboard_data(p_event_id uuid default null)
returns json
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_client record;
  v_event record;
  v_guests json;
  v_categories json;
  v_stats json;
  v_filter_opts json;
  v_effective_expires_at timestamptz;
begin
  select * into v_client from public.clients where user_id = auth.uid();
  if v_client.id is null then
    return json_build_object('success', false, 'message', 'Unauthorized: Client profile not found');
  end if;

  select * into v_event from public.events
   where client_id = v_client.id and (p_event_id is null or id = p_event_id) limit 1;

  if v_event.id is null then
    return json_build_object(
      'success', true, 'client', row_to_json(v_client), 'event', null,
      'stats', '{}'::json, 'categories', '[]'::json, 'filter_options', '{}'::json,
      'recent', '[]'::json, 'guests', '[]'::json);
  end if;

  select ent.expires_at into v_effective_expires_at
  from public.event_entitlements(v_event.id) ent;

  select json_agg(gobj order by created_at desc, id) into v_guests
  from (
    select json_build_object(
      'id', g.id, 'event_id', g.event_id, 'group_name', g.group_name, 'category', g.category,
      'max_pax', g.max_pax, 'invitation_token', g.invitation_token, 'created_at', g.created_at,
      'is_checked_in', g.is_checked_in, 'is_sent', g.is_sent, 'phone', g.phone,
      'invitation_type', g.invitation_type, 'session', g.session, 'updated_at', g.updated_at,
      'rsvp_status', coalesce(r.status, 'pending'), 'pax_confirmed', r.pax_confirmed,
      '_rsvp_at', r.updated_at, '_checkin_at', t.checked_in_at
    ) as gobj, g.created_at, g.id
    from public.guests g
    left join public.rsvps r on r.guest_id = g.id
    left join public.tickets t on t.guest_id = g.id
    where g.event_id = v_event.id
  ) s;

  select json_agg(json_build_object(
           'category', sub.cat, 'total', sub.tot, 'pax', sub.pax,
           'hadir', sub.had, 'absen', sub.abs, 'pending', sub.pend, 'unsent', sub.uns
         ) order by sub.tot desc)
  into v_categories
  from (
    select coalesce(g.category, 'Umum') as cat, count(g.id) as tot,
           coalesce(sum(g.max_pax), 0) as pax,
           count(*) filter (where g.is_checked_in or r.status = 'hadir') as had,
           count(*) filter (where r.status in ('tidak_hadir', 'absen')) as abs,
           count(*) filter (where g.is_sent and coalesce(r.status, 'pending') = 'pending' and not g.is_checked_in) as pend,
           count(*) filter (where not coalesce(g.is_sent, false)) as uns
    from public.guests g
    left join public.rsvps r on r.guest_id = g.id
    where g.event_id = v_event.id
    group by coalesce(g.category, 'Umum')
  ) sub;

  select json_build_object(
    'total_guests', count(*), 'max_quota', v_client.guest_limit, 'tier', v_client.tier,
    'digital', count(*) filter (where coalesce(g.invitation_type, 'digital') <> 'cetak'),
    'cetak', count(*) filter (where g.invitation_type = 'cetak'),
    'hadir', count(*) filter (where r.status = 'hadir'),
    'absen', count(*) filter (where r.status in ('tidak_hadir', 'absen')),
    'pending', count(*) filter (where g.is_sent and coalesce(r.status, 'pending') = 'pending'),
    'unsent', count(*) filter (where not coalesce(g.is_sent, false)),
    'hadir_pax', coalesce(sum(r.pax_confirmed) filter (where r.status = 'hadir'), 0),
    'checked_in', count(*) filter (where g.is_checked_in),
    'attending', count(*) filter (where r.status = 'hadir' or g.is_checked_in),
    'checked_pax', coalesce(sum(g.max_pax) filter (where g.is_checked_in), 0)
  ) into v_stats
  from public.guests g
  left join public.rsvps r on r.guest_id = g.id
  where g.event_id = v_event.id;

  select json_build_object(
    'categories', coalesce((
      select json_agg(cat order by cat) from (
        select distinct coalesce(category, 'Umum') as cat from public.guests where event_id = v_event.id
      ) x), '[]'::json),
    'sessions', coalesce((
      select json_agg(s.name order by s.sort_order) from public.event_sessions s
       where s.event_id = v_event.id), '[]'::json)
  ) into v_filter_opts;

  return json_build_object(
    'success', true,
    'client', row_to_json(v_client),
    'event', (to_jsonb(v_event) || jsonb_build_object(
      'effective_expires_at', v_effective_expires_at,
      'sessions', coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'time_text', s.time_text)
                         order by s.sort_order)
          from public.event_sessions s where s.event_id = v_event.id), '[]'::jsonb))),
    'stats', v_stats,
    'categories', coalesce(v_categories, '[]'::json),
    'filter_options', coalesce(v_filter_opts, '{}'::json),
    'recent', coalesce(v_guests, '[]'::json),
    'guests', coalesce(v_guests, '[]'::json)
  );
end;
$$;

commit;
