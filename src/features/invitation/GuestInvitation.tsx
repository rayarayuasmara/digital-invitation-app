import { MissingSupabaseConfig } from '@/components/MissingSupabaseConfig'
import { isSupabaseConfigured } from '@/lib/supabase'
import { InvitationMarkup } from './InvitationMarkup'
import { InvitationRuntime } from './InvitationRuntime'

export function GuestInvitation({ token, preview = false, demo = false }: {
  token?: string
  preview?: boolean
  demo?: boolean
}) {
  if (!demo && !isSupabaseConfigured) return <MissingSupabaseConfig />

  return (
    <InvitationRuntime token={token ?? ''} preview={preview} demo={demo}>
      <InvitationMarkup demo={demo} />
    </InvitationRuntime>
  )
}
