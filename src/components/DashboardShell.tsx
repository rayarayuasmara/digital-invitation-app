'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { AuthProvider, useAuth } from '@/lib/auth'
import { AuthPage } from '@/screens/AuthPage'
import { DashboardPage } from '@/screens/DashboardPage'
import { ResetPasswordPage } from '@/screens/ResetPasswordPage'

type Route = 'dashboard' | 'login' | 'register' | 'reset-password'

function Shell({ route }: { route: Route }) {
  const { session, loading } = useAuth()
  const router = useRouter()
  const shouldOpenDashboard = !loading && Boolean(session) && (route === 'login' || route === 'register')

  useEffect(() => {
    if (shouldOpenDashboard) router.replace('/dashboard')
  }, [router, shouldOpenDashboard])

  if (loading || shouldOpenDashboard) {
    return <main id="main-content" className="app"><p className="empty" role="status">Memuat…</p></main>
  }
  if (route === 'reset-password') return <ResetPasswordPage />
  if (!session) return <AuthPage initialMode={route === 'register' ? 'signup' : 'login'} />

  return <DashboardPage />
}

export function DashboardShell({ route }: { route: Route }) {
  return (
    <AuthProvider>
      <Shell route={route} />
    </AuthProvider>
  )
}
