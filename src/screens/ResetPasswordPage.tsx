import { useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/arc/button/button'
import { PasswordField } from '@/components/arc/password-field/password-field'
import { useAuth } from '@/lib/auth'
import { getSupabase } from '@/lib/supabase'
import { BrandMark } from '@/components/BrandMark'
import styles from './AuthPage.module.css'

export function ResetPasswordPage() {
  const { session, signOut } = useAuth()
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [invalidLink] = useState(() => {
    if (typeof window === 'undefined') return false
    const { search, hash } = window.location
    return [new URLSearchParams(search), new URLSearchParams(hash.slice(1))]
      .some(params => params.has('error') || params.has('error_code'))
  })

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('Password minimal 8 karakter.')
    if (password !== repeat) return setError('Password baru tidak sama.')
    setBusy(true)
    const { error: err } = await getSupabase().auth.updateUser({ password })
    setBusy(false)
    if (err) return setError('Gagal menyimpan password. Coba lagi.')
    router.replace('/dashboard')
  }

  const cancel = async () => {
    await signOut()
    router.replace('/login')
  }

  if (!session || invalidLink) {
    return (
      <main id="main-content" tabIndex={-1} className={styles.page}>
        <div className={styles.panel}>
          <h1 className={styles.title}>Tautan reset tidak dapat digunakan</h1>
          <p className={styles.intro}>Tautan mungkin sudah dipakai atau kedaluwarsa.
            {session ? ' Minta tautan baru dari menu Akun.' : ' Pilih “Lupa password?” di halaman masuk untuk meminta tautan baru.'}
          </p>
          <a className={styles.brand} href={session ? '/dashboard' : '/login'}>{session ? 'Kembali ke dashboard' : 'Kembali ke halaman masuk'}</a>
        </div>
      </main>
    )
  }

  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <div className={styles.panel}>
        <a href="/" className={styles.brand}><BrandMark size={22} /> Kembali ke RayaRayu</a>
        <h1 className={styles.title}>Password baru</h1>
        <p className={styles.intro}>Buat password baru untuk akun Anda.</p>

        <form onSubmit={submit} className={styles.form}>
          <PasswordField
            label="Password baru"
            messages={{ showPassword: 'Tampilkan kata sandi baru', hidePassword: 'Sembunyikan kata sandi baru' }}
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="new-password"
            description="Minimal 8 karakter."
            required
          />
          <PasswordField
            label="Ulangi password baru"
            messages={{ showPassword: 'Tampilkan ulang kata sandi baru', hidePassword: 'Sembunyikan ulang kata sandi baru' }}
            value={repeat}
            onChange={e => setRepeat(e.target.value)}
            autoComplete="new-password"
            required
          />
          {error && <p role="alert" className={`${styles.message} ${styles.error}`}>{error}</p>}
          <Button type="submit" loading={busy} variant="accent" size="lg">
            Simpan password
          </Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void cancel()}>Batal</Button>
        </form>
      </div>
    </main>
  )
}
