import { getSupabase } from './supabase'

export type GiftAccount = {
  bank: string
  account_number: string
  account_holder: string
}

export async function fetchGiftAccount(eventId: string): Promise<GiftAccount | null> {
  const { data, error } = await getSupabase().from('event_gift_accounts')
    .select('bank, account_number, account_holder').eq('event_id', eventId).maybeSingle()
  if (error) throw error
  return data
}

export async function saveGiftAccount(eventId: string, account: GiftAccount | null) {
  const { error } = await getSupabase().rpc('save_event_gift_account', {
    p_event_id: eventId,
    p_bank: account?.bank ?? null,
    p_account_number: account?.account_number ?? null,
    p_account_holder: account?.account_holder ?? null,
  })
  if (error) throw error
}
