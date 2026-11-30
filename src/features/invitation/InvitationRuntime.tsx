'use client'

import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { getSupabase } from '@/lib/supabase'
import { mountInvitation } from './mount-invitation'

export function InvitationRuntime({ token, preview, demo, children }: {
  token: string
  preview: boolean
  demo: boolean
  children: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!root.current) return
    return mountInvitation(root.current, demo ? null : getSupabase(), token, preview, demo)
  }, [token, preview, demo])

  return <div ref={root}>{children}</div>
}
