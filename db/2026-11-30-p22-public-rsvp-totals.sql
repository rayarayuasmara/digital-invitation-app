begin;

create or replace function public.get_event_rsvp_totals(p_token text)
returns table (total bigint, yes bigint, no bigint, pax bigint)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(*),
         count(*) filter (where r.status = 'hadir'),
         count(*) filter (where r.status in ('tidak_hadir', 'absen')),
         coalesce(sum(r.pax_confirmed) filter (where r.status = 'hadir'), 0)
  from public.get_invitation_details(p_token) invitation
  join public.guests g on g.event_id = invitation.event_id
  left join public.rsvps r on r.guest_id = g.id
  where invitation.is_published and not coalesce(invitation.is_expired, false)
  group by invitation.event_id;
$$;

revoke execute on function public.get_event_rsvp_totals(text) from public, anon, authenticated;
grant execute on function public.get_event_rsvp_totals(text) to anon, authenticated;

-- Pemanggil lama tetap dapat membuka undangan, tetapi tidak lagi menerima daftar tamu.
revoke execute on function public.get_event_rsvp_summary(text) from public, anon, authenticated;

commit;
