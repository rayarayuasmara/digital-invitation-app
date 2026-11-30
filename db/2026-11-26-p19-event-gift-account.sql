begin;

create table public.event_gift_accounts (
  event_id uuid primary key references public.events(id) on delete cascade,
  bank text not null check (char_length(btrim(bank)) between 1 and 60),
  account_number text not null check (account_number ~ '^[0-9]{5,34}$'),
  account_holder text not null check (char_length(btrim(account_holder)) between 1 and 100)
);

alter table public.event_gift_accounts enable row level security;
revoke all on public.event_gift_accounts from public, anon, authenticated;
grant select on public.event_gift_accounts to authenticated;

create policy event_gift_accounts_owner_read on public.event_gift_accounts
for select to authenticated using (
  exists (
    select 1 from public.events e join public.clients c on c.id = e.client_id
    where e.id = event_gift_accounts.event_id and c.user_id = (select auth.uid())
  )
);

-- Saving a confirmed account replaces all three fields atomically.
-- Three NULLs disable the section and remove its stored details.
create function public.save_event_gift_account(
  p_event_id uuid, p_bank text, p_account_number text, p_account_holder text
) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from public.events e join public.clients c on c.id = e.client_id
  where e.id = p_event_id and c.user_id = auth.uid()
  for key share of e;

  if not found then
    raise exception 'Acara tidak ditemukan.' using errcode = '42501';
  end if;

  if p_bank is null and p_account_number is null and p_account_holder is null then
    delete from public.event_gift_accounts where event_id = p_event_id;
  else
    if coalesce(btrim(p_bank), '') = '' or coalesce(btrim(p_account_holder), '') = ''
       or coalesce(btrim(p_account_number), '') !~ '^[0-9]{5,34}$'
       or btrim(p_account_number) ~ '^0+$' then
      raise exception 'Detail rekening tidak valid.' using errcode = '22023';
    end if;

    insert into public.event_gift_accounts (event_id, bank, account_number, account_holder)
    values (p_event_id, btrim(p_bank), btrim(p_account_number), btrim(p_account_holder))
    on conflict (event_id) do update set
      bank = excluded.bank, account_number = excluded.account_number, account_holder = excluded.account_holder;
  end if;
end;
$$;

create function public.get_event_gift_account(p_token text, p_preview boolean)
returns table (bank text, account_number text, account_holder text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  v_event uuid;
begin
  if p_preview then
    select g.event_id into v_event from public.get_event_preview(p_token) g limit 1;
  else
    select g.event_id into v_event from public.get_invitation_details(p_token) g
    where g.is_published and not coalesce(g.is_expired, false) limit 1;
  end if;

  return query select a.bank, a.account_number, a.account_holder
  from public.event_gift_accounts a where a.event_id = v_event;
end;
$$;

revoke execute on function public.save_event_gift_account(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.save_event_gift_account(uuid,text,text,text) to authenticated;
revoke execute on function public.get_event_gift_account(text,boolean) from public, anon, authenticated;
grant execute on function public.get_event_gift_account(text,boolean) to anon, authenticated;

commit;
