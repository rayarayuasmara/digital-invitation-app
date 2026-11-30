import { useRef, useState } from 'react'
import { ChevronRight, ExternalLink } from 'lucide-react'
import { isInvitationExpired, publishEvent, type DashboardData } from '@/lib/dashboard'
import { saveTemplates, type Templates } from '@/lib/whatsapp'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/arc/button/button'
import { Badge } from '@/components/arc/badge/badge'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { Dialog, DialogContent, DialogTrigger } from '@/components/arc/dialog/dialog'
import { EventDetailsEditor } from './EventDetailsEditor'
import { GiftAccountEditor } from './GiftAccountEditor'
import { InvitationMessages } from './InvitationMessages'
import styles from './InvitationWorkspace.module.css'

type Props = {
  data: DashboardData
  onShare: () => void
  onChanged: () => Promise<void>
  notify: (message: string) => void
  onOpenAccount: () => void
  onOpenGuests?: () => void
  draft: Templates | null
  onDraftChange: (templates: Templates | null) => void
  onTemplatesSaved: (templates: Templates) => void
}

export function InvitationPage({ data, onShare, onChanged, notify, onOpenAccount, onOpenGuests, draft, onDraftChange, onTemplatesSaved }: Props) {
  const event = data.event!
  const [segment, setSegment] = useState('ringkasan')
  const [editing, setEditing] = useState(false)
  const editTrigger = useRef<HTMLButtonElement>(null)
  const [editingGift, setEditingGift] = useState(false)
  const giftTrigger = useRef<HTMLButtonElement>(null)
  const [publishOpen, setPublishOpen] = useState(false)
  const [published, setPublished] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const saved = event.wa_templates ?? {}
  const live = Boolean(event.published_at || published)
  const expired = isInvitationExpired(event)
  const rows: [label: string, value: string | null | undefined, layout?: 'link'][] = [
    ['Judul acara', event.title], ['Alamat tautan', `rayarayu.id/${event.slug}`, 'link'],
    ['Tanggal', event.event_date && Number.isFinite(Date.parse(event.event_date))
      ? new Date(event.event_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }) : null],
    ['Tempat', event.location],
    ...(event.sessions?.length
      ? event.sessions.map(({ name, time_text }): [string, typeof time_text] => [name, time_text])
      : [['Sesi', null] as [string, null]]),
  ]
  const close = () => {
    setEditing(false)
    requestAnimationFrame(() => editTrigger.current?.focus({ preventScroll: true }))
  }
  const closeGift = () => {
    setEditingGift(false)
    requestAnimationFrame(() => giftTrigger.current?.focus({ preventScroll: true }))
  }
  const publish = async () => {
    if (publishing) return
    setPublishing(true)
    try {
      await publishEvent(event.id)
      setPublished(true)
      setPublishOpen(false)
      notify('Undangan berhasil diterbitkan.')
      await onChanged()
    } catch (e) { notify(e instanceof Error ? e.message : 'Undangan belum bisa diterbitkan.') }
    finally { setPublishing(false) }
  }
  const change = (category: string, value: string | null) => {
    const next = { ...(draft ?? saved) }
    if (value === null) delete next[category]
    else next[category] = value
    setError('')
    onDraftChange(Object.keys(next).length === Object.keys(saved).length && Object.entries(next).every(([k,v]) => saved[k] === v) ? null : next)
  }
  const save = async () => {
    if (!draft || saving) return
    setSaving(true)
    setError('')
    try {
      await saveTemplates(event.id, draft)
      onTemplatesSaved(draft)
      notify('Pesan WhatsApp disimpan.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Pesan belum bisa disimpan. Coba lagi.') }
    finally { setSaving(false) }
  }
  return <>
    <PageHeader title="Undangan" account={{ name: data.client.name, onOpen: onOpenAccount }} />
    <div className={styles.workspace}>
      <SegmentedControl fullWidth label="Bagian undangan" value={segment} onValueChange={setSegment}
        options={[{ value: 'ringkasan', label: 'Ringkasan' }, { value: 'pesan', label: 'Pesan WhatsApp' }]} />
      {segment === 'pesan' ? <InvitationMessages data={data} templates={draft ?? saved} dirty={!!draft}
        busy={saving} error={error} change={change} save={save} discard={() => { setError(''); onDraftChange(null) }} /> :
        <div className={styles.panel}>
          <section className="ios-group" aria-labelledby="ringkasan-acara">
            <h2 className="ios-section-title" id="ringkasan-acara">Detail acara</h2>
            <div className="ios-group-body">
               <dl className={styles.rows}>{rows.map(([label, value, layout], i) => layout === 'link' ? (
                <div className="ios-row" key={i}>
                  <dt>{label}</dt>
                  <dd className={styles.addressValue}>{value}</dd>
                </div>
              ) : (
                <div className="ios-row" key={i}>
                  <dt>{label}</dt><dd>{value || 'Belum diatur'}</dd>
                </div>
              ))}</dl>
              <button ref={editTrigger} type="button" className={styles.editRow} onClick={() => setEditing(true)}>
                <span>Ubah detail acara</span>
                <ChevronRight size={16} aria-hidden />
              </button>
            </div>
            <p className="ios-group-note">
              {live
                ? 'Tautan pribadi per tamu dibuat di tab Tamu.'
                : 'Ini bagian awal tautan. Tautan lengkap tersedia per tamu di tab Tamu dan aktif setelah undangan diterbitkan.'}
            </p>
          </section>
          <section className="ios-group" aria-labelledby="ringkasan-tanda-kasih">
            <h2 className="ios-section-title" id="ringkasan-tanda-kasih">Tanda Kasih</h2>
            <div className="ios-group-body">
              <button ref={giftTrigger} type="button" className={styles.editRow} onClick={() => setEditingGift(true)}>
                <span>Atur rekening hadiah</span>
                <ChevronRight size={16} aria-hidden />
              </button>
            </div>
            <p className="ios-group-note">Rekening hanya ditampilkan setelah kamu menyimpan dan mengonfirmasi detailnya.</p>
          </section>
          <section className="ios-group" aria-labelledby="ringkasan-publikasi">
            <div className={`ios-section-title ${styles.heading}`}>
              <h2 id="ringkasan-publikasi">Publikasi</h2>
              <Badge pill dot tone={live && !expired ? 'success' : 'warning'}>{expired ? 'Masa aktif berakhir' : live ? 'Terbit' : 'Draf'}</Badge>
            </div>
            {!live && <div className={styles.publishCta}>
              <Dialog open={publishOpen} onOpenChange={v => { if (!publishing) setPublishOpen(v) }}>
                <DialogTrigger asChild><Button variant="accent" size="lg" fullWidth>Terbitkan undangan</Button></DialogTrigger>
                <DialogContent title="Terbitkan undangan?" description="Tamu dapat membuka undangan setelah diterbitkan. Masa aktif paket dimulai saat undangan terbit, dan alamat tautan terkunci.">
                  <div className="dialog-actions"><Button variant="accent" size="xl" fullWidth loading={publishing} onClick={publish}>Terbitkan</Button>
                    <Button variant="secondary" size="xl" fullWidth disabled={publishing} onClick={() => setPublishOpen(false)}>Batal</Button></div>
                </DialogContent></Dialog>
              <p className={styles.publishHint}>Paket aktif dimulai saat terbit. Alamat tautan tidak bisa diubah setelahnya.</p>
            </div>}
            {event.preview_token && <div className="ios-group-body">
              <a className="ios-action" href={`/pratinjau/${event.slug}/${event.preview_token}`} target="_blank" rel="noopener noreferrer">Buka pratinjau <ExternalLink size={15} aria-hidden /></a>
              <button type="button" className="ios-action" onClick={onShare}>Salin tautan pratinjau</button>
              {live && !expired && onOpenGuests && <button type="button" className="ios-action" onClick={onOpenGuests}>Bagikan ke tamu</button>}
            </div>}
            <p className="ios-group-note">{expired ? 'Undangan masih dapat dibaca. RSVP dan pengiriman ucapan ditutup.' : live ? 'Bagikan tautan pribadi setiap tamu dari tab Tamu.' : 'Periksa pratinjau. Setelah terbit, paket aktif dimulai dan alamat tautan terkunci.'}</p>
          </section>
        </div>}
    </div>
    {editing && <EventDetailsEditor event={event} onClose={close} onSaved={async () => { close(); notify('Detail acara disimpan.'); await onChanged() }} />}
    {editingGift && <GiftAccountEditor key={event.id} eventId={event.id} onClose={closeGift} onSaved={enabled => {
      closeGift()
      notify(enabled ? 'Rekening Tanda Kasih disimpan.' : 'Tanda Kasih dinonaktifkan.')
    }} />}
  </>
}
