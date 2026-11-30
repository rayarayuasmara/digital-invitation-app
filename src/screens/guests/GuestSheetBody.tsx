import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Copy, Printer, Smartphone, Trash2 } from 'lucide-react'
import { BottomSheetForm } from '@/components/BottomSheetForm'
import { Input } from '@/components/arc/input/input'
import { Select } from '@/components/arc/select/select'
import { Switch } from '@/components/arc/switch/switch'
import SegmentedControl from '@/components/arc/segmented-control/segmented-control'
import { AdaptiveStepper, AdaptiveStepperDecrement, AdaptiveStepperIncrement, AdaptiveStepperValue } from '@/components/motion/adaptive-stepper'
import type { Guest, GuestForm } from '@/lib/guests'
import { statusLabels } from '@/lib/guest-status'
import { emptyForm } from './guest-helpers'
import styles from './GuestSheetBody.module.css'

/** The three RSVP states a client can set by hand; `pending` clears the RSVP row. */
export type RsvpChoice = 'hadir' | 'tidak_hadir' | 'pending'

/** What the status control shows: the RSVP itself plus the invitation's delivery state. */
type StatusChoice = 'belum_terkirim' | 'pending' | 'hadir' | 'tidak_hadir'

export type SaveFlags = { isSent?: boolean; isCheckedIn?: boolean; rsvpStatus?: RsvpChoice }

export type BodyProps = {
  guest: Guest | null
  categories: string[]
  sessions: string[]
  onSave: (form: GuestForm, flags: SaveFlags) => Promise<void>
  onCopyLink?: () => void
  onDelete?: () => void
}

const statusChoices: { value: StatusChoice; label: string }[] = [
  { value: 'hadir', label: statusLabels.hadir },
  { value: 'tidak_hadir', label: statusLabels.tidak_hadir },
  { value: 'pending', label: statusLabels.pending },
  { value: 'belum_terkirim', label: statusLabels.belum_terkirim },
]

const invitationTypes = [
  { value: 'digital', label: 'Digital', Icon: Smartphone },
  { value: 'cetak', label: 'Cetak', Icon: Printer },
] as const

function rsvpOf(guest: Guest | null): RsvpChoice {
  if (guest?.rsvp_status === 'hadir') return 'hadir'
  if (guest?.rsvp_status === 'tidak_hadir' || guest?.rsvp_status === 'absen') return 'tidak_hadir'
  return 'pending'
}

export function GuestSheetBody({ guest, categories, sessions, onSave, onCopyLink, onDelete }: BodyProps) {
  const fieldId = useId()
  const [form, setForm] = useState<GuestForm>(
    guest
      ? {
          name: guest.group_name,
          category: guest.category,
          maxPax: guest.max_pax,
          phone: guest.phone ?? '',
          invitationType: guest.invitation_type === 'cetak' ? 'cetak' : 'digital',
          session: guest.session ?? sessions[0] ?? '',
        }
      : { ...emptyForm, session: sessions[0] ?? '' },
  )
  const [rsvp, setRsvp] = useState<RsvpChoice>(rsvpOf(guest))
  const [sent, setSent] = useState(guest?.is_sent ?? false)
  const [checkedIn, setCheckedIn] = useState(guest?.is_checked_in ?? false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = <K extends keyof GuestForm>(key: K, value: GuestForm[K]) => setForm(f => ({ ...f, [key]: value }))

  // A printed invitation always counts as sent and present, as the RPC enforces.
  const isPrint = form.invitationType === 'cetak'
  // A checked-in guest has clearly arrived, even when the RSVP row was never written.
  const status: StatusChoice = isPrint || checkedIn
    ? 'hadir'
    : !sent
      ? 'belum_terkirim'
      : rsvp === 'pending'
        ? 'pending'
        : rsvp

  /** One control drives all three switches, so the states can never contradict each other. */
  const pickStatus = (next: StatusChoice) => {
    if (next === 'belum_terkirim') {
      setSent(false)
      setRsvp('pending')
      setCheckedIn(false)
      return
    }
    setSent(true)
    // Pending keeps the sent flag and clears the RSVP response.
    setRsvp(next === 'pending' ? 'pending' : next)
    // Only "Hadir" can sit next to a check-in; the other states have not arrived.
    if (next !== 'hadir') setCheckedIn(false)
  }

  // Clearing the delivery state resets the guest: no RSVP and no check-in yet.
  const changeSent = (next: boolean) => {
    setSent(next)
    if (next) return
    setRsvp('pending')
    setCheckedIn(false)
  }

  // Someone who is checked in must have arrived, so the RSVP and the delivery follow.
  const changeCheckedIn = (next: boolean) => {
    setCheckedIn(next)
    if (!next) return
    setRsvp('hadir')
    setSent(true)
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    setError('')
    if (!form.name.trim()) return setError('Nama tamu wajib diisi.')
    if (form.maxPax < 1) return setError('Jumlah orang minimal 1.')
    setBusy(true)
    try {
      await onSave(
        { ...form, name: form.name.trim(), phone: form.phone.trim() },
        guest
          ? {
              isSent: isPrint ? true : sent,
              isCheckedIn: checkedIn,
              rsvpStatus: isPrint || checkedIn ? 'hadir' : rsvp,
            }
          : {},
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tamu.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <BottomSheetForm className={styles.form} onSubmit={submit} busy={busy} error={error}
      submitLabel={guest ? 'Simpan perubahan' : 'Tambah tamu'}>
      <section className="ios-group" aria-label="Data tamu">
        <div className="ios-group-body">
          <div className="ios-row">
            <Input fieldClassName="ios-field" label="Nama tamu" name="guestName" autoComplete="off" placeholder="Isi nama…"
              value={form.name} onChange={e => set('name', e.target.value)} required />
          </div>
          <div className="ios-row">
            <Input fieldClassName="ios-field" label="No. WhatsApp" name="guestPhone" type="tel" inputMode="tel" autoComplete="off"
              placeholder="Opsional" value={form.phone} onChange={e => set('phone', e.target.value)} />
          </div>
          <div className={`ios-row ${styles.selectRow}`}>
            <Select row label="Kategori" placeholder="Pilih kategori" value={form.category}
              onValueChange={v => set('category', v)} options={categories.map(c => ({ value: c, label: c }))} />
          </div>
          {sessions.length > 0 && <div className={`ios-row ${styles.selectRow}`}>
            <Select row label="Sesi" placeholder="Pilih sesi" value={form.session}
              onValueChange={v => set('session', v)} options={sessions.map(s => ({ value: s, label: s }))} />
          </div>}
        </div>
      </section>

      <section className="ios-group" aria-label="Jenis dan kapasitas undangan">
        <div className="ios-group-body">
          <div className="ios-row ios-row-stack">
            <fieldset className="ios-segment-field">
              <legend className="sr-only">Jenis undangan</legend>
              <div className="invitation-type-options">
                {invitationTypes.map(({ value, label, Icon }) => (
                  <label key={value} className="invitation-type-option">
                    <input
                      className="sr-only"
                      type="radio"
                      name={`${fieldId}-invitation-type`}
                      value={value}
                      checked={form.invitationType === value}
                      onChange={() => set('invitationType', value)}
                    />
                    <span className="invitation-type-preview">
                      <Icon size={18} aria-hidden />
                      <span>{label}</span>
                      <Check className="invitation-type-check" size={15} strokeWidth={2.5} aria-hidden />
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className={`ios-row ${styles.capacity}`}>
            <span className={styles.capacityLabel} id={`${fieldId}-pax`}>Kapasitas undangan</span>
            <div data-beui className={styles.capacityControl}>
              <AdaptiveStepper
                value={form.maxPax}
                min={1}
                max={50}
                onValueChange={v => set('maxPax', v)}
                aria-labelledby={`${fieldId}-pax`}
              >
                <AdaptiveStepperDecrement />
                <AdaptiveStepperValue />
                <AdaptiveStepperIncrement />
              </AdaptiveStepper>
            </div>
          </div>
        </div>
      </section>

      {guest && (
        <section className="ios-group" aria-labelledby={`${fieldId}-attendance`}>
          <h3 className="ios-section-title" id={`${fieldId}-attendance`}>Status dan kehadiran</h3>
          <div className="ios-group-body">
            <div className="ios-row ios-row-stack">
              <div className="w-full">
                <fieldset disabled={isPrint} className="ios-segment-field">
                  <SegmentedControl
                    label="Status undangan"
                    fullWidth
                    value={status}
                    onValueChange={v => pickStatus(v as StatusChoice)}
                    options={statusChoices}
                  />
                </fieldset>
              </div>
            </div>
            <div className="ios-row">
              <span className="ios-row-label" id={`${fieldId}-sent`}>Undangan terkirim</span>
              <Switch
                aria-labelledby={`${fieldId}-sent`}
                checked={isPrint || sent}
                disabled={isPrint}
                onCheckedChange={changeSent}
              />
            </div>
            <div className="ios-row">
              <span className="ios-row-label" id={`${fieldId}-checkin`}>Sudah check-in</span>
              <Switch
                aria-labelledby={`${fieldId}-checkin`}
                checked={checkedIn}
                onCheckedChange={changeCheckedIn}
              />
            </div>
          </div>
          {isPrint && (
            <p className="ios-group-note">Undangan cetak otomatis tercatat terkirim dan hadir.</p>
          )}
        </section>
      )}

      {guest && (onCopyLink || onDelete) && (
        <section className="ios-group" aria-labelledby={`${fieldId}-actions`}>
          <h3 className="ios-section-title" id={`${fieldId}-actions`}>Tindakan</h3>
          <div className="ios-group-body">
            {onCopyLink && <button type="button" className={`ios-action ${styles.action}`} onClick={onCopyLink}>
              <Copy size={17} strokeWidth={1.9} aria-hidden /> Salin tautan undangan
            </button>}
            {onDelete && <button type="button" className={`ios-action is-destructive ${styles.action}`} onClick={onDelete}>
              <Trash2 size={17} strokeWidth={1.9} aria-hidden /> Hapus tamu
            </button>}
          </div>
        </section>
      )}

    </BottomSheetForm>
  )
}
