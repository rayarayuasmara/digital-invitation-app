import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '@/components/arc/button/button'
import { Input } from '@/components/arc/input/input'
import { PasswordField } from '@/components/arc/password-field/password-field'
import { getSupabase } from '@/lib/supabase'
import { BrandMark } from '@/components/BrandMark'
import styles from './AuthPage.module.css'

type Mode = 'login' | 'signup' | 'forgot'

const heading: Record<Mode, string> = { login: 'Masuk', signup: 'Buat akun', forgot: 'Atur ulang kata sandi' }

const subtitle: Record<Mode, string> = {
  login: 'Masuk untuk mengelola tamu dan detail acara Anda.',
  signup: 'Buat akun untuk mulai mengelola undangan Anda.',
  forgot: 'Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.',
}

function friendlySignupError(message: string) {
  if (/already registered|already exists|user already/i.test(message)) return 'Email ini sudah terdaftar. Coba masuk.'
  if (/rate limit/i.test(message)) return 'Terlalu banyak percobaan email. Coba lagi beberapa menit lagi.'
  if (/invalid/i.test(message) && /email/i.test(message)) return 'Email ini tidak diterima. Gunakan email aktif yang lain.'
  if (/password/i.test(message)) return 'Password terlalu lemah. Gunakan minimal 8 karakter.'
  return message
}

export function AuthPage({ initialMode }: { initialMode: 'signup' | 'login' }) {
  const [mode, setMode] = useState<Mode>(initialMode)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const title = useRef<HTMLHeadingElement>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')

  const switchMode = (next: Mode) => {
    setMode(next)
    setError('')
    setNotice('')
    requestAnimationFrame(() => title.current?.focus())
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)

    if (mode === 'login') {
      const { error: err } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password })
      setBusy(false)
      if (err) setError('Login gagal. Periksa email dan password.')
      return
    }

    if (mode === 'signup') {
      if (password.length < 8) {
        setBusy(false)
        setError('Password minimal 8 karakter.')
        return
      }
      const { data, error: err } = await getSupabase().auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { name: name.trim(), phone: phone.trim() || null },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      })
      setBusy(false)
      if (err) {
        setError(friendlySignupError(err.message))
        return
      }
      if (!data.session) setNotice('Akun dibuat. Cek email untuk konfirmasi, lalu masuk.')
      return
    }

    const { error: err } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setBusy(false)
    if (err && /rate limit|too many/i.test(err.message)) {
      setError('Terlalu banyak permintaan. Coba lagi beberapa menit lagi.')
      return
    }
    if (err) {
      setError('Gagal mengirim tautan. Coba lagi.')
      return
    }
    setNotice('Jika email terdaftar, tautan reset sudah dikirim.')
  }

  return (
    <main id="main-content" tabIndex={-1} className={styles.page}>
      <div className={styles.panel}>
        <a href="/" className={styles.brand}><BrandMark size={22} /> Kembali ke RayaRayu</a>
        <h1 ref={title} tabIndex={-1} className={styles.title}>{heading[mode]}</h1>
        <p className={styles.intro}>{subtitle[mode]}</p>

        <form onSubmit={submit} className={styles.form}>
          {mode === 'signup' && (
            <>
              <Input label="Nama" value={name} onChange={e => setName(e.target.value)} autoComplete="name" required />
              <Input
                label="No. WhatsApp (opsional)"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                description="Untuk bantuan dan pengingat acara. Tidak ditampilkan ke tamu."
              />
            </>
          )}

          <Input
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          {mode !== 'forgot' && (
            <PasswordField
              label="Password"
              messages={{ showPassword: 'Tampilkan kata sandi', hidePassword: 'Sembunyikan kata sandi' }}
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              minLength={mode === 'signup' ? 8 : undefined}
              description={mode === 'signup' ? 'Minimal 8 karakter.' : undefined}
              required
            />
          )}

          {mode === 'login' && (
            <p className={styles.forgot}>
              <button type="button" onClick={() => switchMode('forgot')} className={styles.link}>Lupa password?</button>
            </p>
          )}

          {error && <p role="alert" className={`${styles.message} ${styles.error}`}>{error}</p>}
          {notice && <p role="status" className={styles.message}>{notice}</p>}

          <Button type="submit" loading={busy} variant="accent" size="lg">
            {mode === 'login' ? 'Masuk' : mode === 'signup' ? 'Daftar' : 'Kirim tautan reset'}
          </Button>
        </form>

        <p className={styles.secondary}>
          {mode === 'login' && (
            <button type="button" onClick={() => switchMode('signup')} className={styles.link}>Belum punya akun? Daftar</button>
          )}
          {mode === 'signup' && (
            <button type="button" onClick={() => switchMode('login')} className={styles.link}>Sudah punya akun? Masuk</button>
          )}
          {mode === 'forgot' && (
            <button type="button" onClick={() => switchMode('login')} className={styles.link}>Kembali ke masuk</button>
          )}
        </p>
      </div>
    </main>
  )
}
