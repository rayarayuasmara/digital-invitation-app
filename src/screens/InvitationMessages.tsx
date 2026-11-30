import { useRef, useState } from 'react'
import { ChevronDown, Pencil } from 'lucide-react'
import { Badge } from '@/components/arc/badge/badge'
import { Button } from '@/components/arc/button/button'
import { Select } from '@/components/arc/select/select'
import { DEFAULT_TEMPLATE, categoriesOf, fillTemplate, TEMPLATE_VARIABLES, type Templates } from '@/lib/whatsapp'
import type { DashboardData } from '@/lib/dashboard'
import styles from './InvitationWorkspace.module.css'

const themes = [
  { name: 'Formal', text: DEFAULT_TEMPLATE },
  { name: 'Hangat', text: 'Halo {nama},\n\nHari bahagia kami terasa lebih lengkap dengan kehadiranmu di {acara}.\n\nKita bertemu pada {tanggal}, pukul {waktu} di {lokasi}, ya.\n\nIni undangan untukmu:\n{link}' },
  { name: 'Ringkas', text: 'Halo {nama}! Simpan tanggalnya, ya!\n\n{acara}\n{tanggal} · {waktu}\n{lokasi}\n\nDetail undangan: {link}' },
]

type Props = {
  data: DashboardData
  templates: Templates
  dirty: boolean
  busy: boolean
  error: string
  change: (category: string, value: string | null) => void
  save: () => void
  discard: () => void
}

export function InvitationMessages({ data, templates, dirty, busy, error, change, save, discard }: Props) {
  const [category, setCategory] = useState('Umum')
  const editor = useRef<HTMLTextAreaElement>(null)
  const event = data.event!
  const categories = categoriesOf(data)
  const general = templates.Umum?.trim() || DEFAULT_TEMPLATE
  const text = templates[category] ?? (category === 'Umum' ? DEFAULT_TEMPLATE : general)
  const effective = text.trim() || general
  const selected = themes.find(t => t.text === effective)
  const custom = !selected
  const exampleGuest = data.guests.find(guest => guest.category === category) ?? data.guests[0]
  const sampleRecipient = {
    group_name: exampleGuest?.group_name ?? '[Nama tamu]',
    session: exampleGuest?.session ?? null,
    invitation_token: 'contoh',
  }
  const preview = fillTemplate(effective, event, sampleRecipient)
  /** The card shows the message itself, minus the greeting every theme opens with. */
  const sampleLine = (template: string) => {
    const lines = fillTemplate(template, event, sampleRecipient)
      .replaceAll('*', '')
      .split('\n')
      .map(line => line.trim().replace(/^halo\b[^\n]*?[,.!]\s*/i, ''))
      .filter(Boolean)
    return lines[0] ?? ''
  }
  const insert = (token: string) => {
    const field = editor.current
    if (!field) return
    const start = field.selectionStart
    change(category, text.slice(0, start) + token + text.slice(field.selectionEnd))
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(start + token.length, start + token.length) })
  }
  return <section className={styles.panel} aria-label="Pesan WhatsApp">
    <section className="ios-group" aria-labelledby="pesan-pengantar">
      <h2 className="ios-section-title" id="pesan-pengantar">Pesan pengantar</h2>
      <p className="ios-group-note">{data.guests.length ? 'Pilih gaya pesan yang menyertai tautan undangan tamu.' : 'Belum ada tamu? Siapkan pesan sekarang. Nama dan tautan akan terisi saat undangan dikirim.'}</p>
      {categories.length > 1 && <div className="ios-group-body">
        <Select row label="Atur pesan untuk" value={category} disabled={busy} onValueChange={setCategory}
          options={categories.map(c => ({ value: c, label: c === 'Umum' ? 'Semua tamu (pesan umum)' : c }))} />
        {category !== 'Umum' && templates[category] != null && (
          <button type="button" className={`ios-action ${styles.editRow}`} disabled={busy} onClick={() => change(category, null)}>Kembali ke pesan umum</button>
        )}
      </div>}
      {category !== 'Umum' && <p className="ios-group-note">{templates[category]?.trim() ? 'Kategori ini memakai pesan khusus.' : 'Kategori ini mengikuti pesan umum.'}</p>}
    </section>
    <section className="ios-group" aria-labelledby="gaya-pesan">
      <div className={`ios-section-title ${styles.heading}`}>
        <h2 id="gaya-pesan">Pilih gaya pesan</h2>
        {custom && <Badge size="sm" pill>Kustom</Badge>}
      </div>
      <fieldset className={`ios-group-body ${styles.themes}`} aria-labelledby="gaya-pesan" disabled={busy}>
        {themes.map(t => <label key={t.name} className={`ios-row ${styles.theme}`}>
          <input type="radio" name="gaya-pesan" aria-label={t.name} checked={selected === t} onChange={() => change(category, t.text)} />
          <span><strong>{t.name}</strong><small>{sampleLine(t.text)}</small></span>
        </label>)}
      </fieldset>
      {custom && <p className="ios-group-note">Pesan Anda sendiri. Pilih gaya di atas untuk memakai contohnya lagi.</p>}
    </section>
    <section className="ios-group" aria-labelledby="pratinjau-pesan">
      <h2 className="ios-section-title" id="pratinjau-pesan">Pratinjau pesan</h2>
      <div className={`ios-group-body ${styles.preview}`}>
        <div className={styles.bubble}>{preview.split(/(\*[^*\n]+\*)/g).map((s,i) => s.startsWith('*') && s.endsWith('*') ? <strong key={i}>{s.slice(1,-1)}</strong> : s)}</div>
      </div>
      <p className="ios-group-note">{exampleGuest ? 'Nama di atas diambil dari daftar tamu. Tautan di atas hanya contoh.' : 'Nama dan tautan pribadi akan terisi sesuai tamu saat undangan dibagikan.'}</p>
    </section>
    <details className={`ios-group-body ${styles.custom}`} key={category}>
      <summary>
        <Pencil size={16} strokeWidth={1.9} aria-hidden />
        <span>Sesuaikan isi pesan</span>
        <ChevronDown className={styles.customChevron} size={18} strokeWidth={2} aria-hidden />
      </summary>
      <div className={styles.customBody}>
        <label htmlFor="isi-pesan">Teks pesan</label>
        <textarea id="isi-pesan" ref={editor} value={text} rows={8} disabled={busy} onChange={e => change(category, e.target.value)} />
        <p>Sisipkan detail di posisi kursor:</p>
        <div className={styles.tokens}>{TEMPLATE_VARIABLES.map(v => <Button key={v} type="button" variant="secondary" size="sm" disabled={busy} onClick={() => insert(v)}>{v}</Button>)}</div>
      </div>
    </details>
    {error && <p className="form-error" role="alert">{error}</p>}
    {dirty && <div className={styles.saveBar}>
      <p className={styles.saveStatus} role="status">Perubahan pesan belum disimpan.</p>
      <div className={styles.saveActions}>
        <Button variant="accent" size="lg" fullWidth loading={busy} onClick={save}>Simpan pesan</Button>
        <Button variant="ghost" size="sm" disabled={busy} aria-label="Buang perubahan" onClick={discard}>Buang</Button>
      </div>
    </div>}
  </section>
}
