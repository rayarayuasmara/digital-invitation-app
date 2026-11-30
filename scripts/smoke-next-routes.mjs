import assert from 'node:assert/strict'
import test from 'node:test'

const origin = process.env.SMOKE_APP_URL || 'http://localhost:3000'

for (const path of ['/', '/dashboard', '/login', '/register', '/reset-password', '/scanner', '/demo-undangan']) {
  test(`${path} merender dokumen HTML`, async () => {
    const response = await fetch(new URL(path, origin), { redirect: 'manual' })
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type') ?? '', /text\/html/)
  })
}

for (const path of [
  '/acara-uji/token-uji',
  '/pratinjau/acara-uji/token-uji',
  '/invitation.html?token=token-uji',
]) {
  test(`${path} mempertahankan shell undangan`, async () => {
    const response = await fetch(new URL(path, origin), { redirect: 'manual' })
    assert.equal(response.status, 200)
    const markup = await response.text()
    assert.match(markup, /\bid="invitation-title"/, 'Jalankan aplikasi dengan konfigurasi Supabase staging atau fixture.')
    assert.match(markup, /<meta name="robots" content="[^"]*noindex/)
  })
}

test('path yang tidak terdaftar memberi 404', async () => {
  const response = await fetch(new URL('/route/uji/tidak-ada', origin), { redirect: 'manual' })
  assert.equal(response.status, 404)
})
