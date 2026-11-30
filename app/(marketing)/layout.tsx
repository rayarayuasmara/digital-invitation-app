import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '@fontsource-variable/geist'
import '@/styles/tokens.css'
import '@/styles/brand.css'
import './marketing.css'

export const metadata: Metadata = {
  title: 'RayaRayu - Platform Undangan Digital Eksklusif',
  icons: '/favicon.svg',
}

export const viewport: Viewport = { themeColor: '#0f172a' }

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-slate-900 text-slate-100 antialiased selection:bg-brand-action selection:text-brand-on-action">
        <a href="#main-content" className="marketing-skip">Langsung ke konten utama</a>
        {children}
      </body>
    </html>
  )
}
