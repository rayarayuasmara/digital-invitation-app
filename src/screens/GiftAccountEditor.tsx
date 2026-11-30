import { useEffect, useId, useState, type FormEvent } from 'react'
import { BottomSheet } from '@/components/arc/bottom-sheet/bottom-sheet'
import { BottomSheetForm } from '@/components/BottomSheetForm'
import { Button } from '@/components/arc/button/button'
import { Checkbox } from '@/components/arc/checkbox/checkbox'
import { Input } from '@/components/arc/input/input'
import { Switch } from '@/components/arc/switch/switch'
import { fetchGiftAccount, saveGiftAccount, type GiftAccount } from '@/lib/gift-account'
import styles from './GiftAccountEditor.module.css'

const empty: GiftAccount = { bank: '', account_number: '', account_holder: '' }

export function GiftAccountEditor({ eventId, onClose, onSaved }: {
  eventId: string
  onClose: () => void
  onSaved: (enabled: boolean) => void
}) {
  const fieldId = useId()
  const [account, setAccount] = useState(empty)
  const [enabled, setEnabled] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchGiftAccount(eventId).then(saved => {
      if (!active) return
      setAccount(saved ?? empty)
      setEnabled(Boolean(saved))
      setConfirmed(Boolean(saved))
      setStatus('ready')
    }).catch(() => { if (active) setStatus('failed') })
    return () => { active = false }
  }, [eventId, retry])

  const change = (field: keyof GiftAccount, value: string) => {
    setAccount(current => ({ ...current, [field]: value }))
    setConfirmed(false)
    setError('')
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status !== 'ready' || saving) return
    const details = {
      bank: account.bank.trim(),
      account_number: account.account_number.trim(),
      account_holder: account.account_holder.trim(),
    }
    if (enabled) {
      if (!details.bank || !details.account_holder || !/^(?!0+$)[0-9]{5,34}$/.test(details.account_number)) {
        setError('Isi nama bank, nomor rekening 5–34 digit, dan nama pemilik yang benar.')
        return
      }
      if (!confirmed) {
        setError('Konfirmasi bahwa detail rekening sudah benar.')
        return
      }
    }

    setError('')
    setSaving(true)
    try {
      await saveGiftAccount(eventId, enabled ? details : null)
      onSaved(enabled)
    } catch {
      setError('Pengaturan Tanda Kasih belum tersimpan. Coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <BottomSheet open onOpenChange={open => { if (!open && !saving) onClose() }}
      title="Tanda Kasih" closeLabel="Tutup Tanda Kasih" detents={[.92]}>
      {status === 'ready' ? (
        <BottomSheetForm onSubmit={submit} busy={saving} error={error} submitLabel="Simpan Tanda Kasih">
          <section className="ios-group" aria-labelledby={`${fieldId}-account`}>
            <h3 className="ios-section-title" id={`${fieldId}-account`}>Rekening hadiah</h3>
            <div className="ios-group-body">
              <div className="ios-row">
                <span className="ios-row-label" id={`${fieldId}-show`}>Tampilkan Tanda Kasih</span>
                <Switch
                  aria-labelledby={`${fieldId}-show`}
                  checked={enabled}
                  disabled={saving}
                  onCheckedChange={next => { setEnabled(next); setError('') }}
                />
              </div>
              {enabled && (
                <>
                  <div className="ios-row">
                    <Input fieldClassName="ios-field" label="Nama bank" placeholder="Contoh: BCA" value={account.bank} maxLength={60} required disabled={saving}
                      onChange={event => change('bank', event.target.value)} />
                  </div>
                  <div className="ios-row">
                    <Input fieldClassName="ios-field" label="Nomor rekening" placeholder="5–34 digit" value={account.account_number} maxLength={34} inputMode="numeric" required disabled={saving}
                      onChange={event => change('account_number', event.target.value)} />
                  </div>
                  <div className="ios-row">
                    <Input fieldClassName="ios-field" label="Nama pemilik" placeholder="Nama sesuai rekening" value={account.account_holder} maxLength={100} required disabled={saving}
                      onChange={event => change('account_holder', event.target.value)} />
                  </div>
                </>
              )}
            </div>
            <p className="ios-group-note">
              {enabled
                ? 'Opsional. Detail ini bisa dilihat dan disalin oleh siapa pun yang memiliki tautan undangan aktif atau pratinjau.'
                : 'Jika disimpan dalam keadaan nonaktif, rekening yang pernah disimpan akan dihapus dari acara ini.'}
            </p>
          </section>

          {enabled && (
            <section className="ios-group" aria-label="Konfirmasi rekening">
              <div className="ios-group-body">
                <div className={`ios-row ${styles.confirmRow}`}>
                  <Checkbox
                    label="Saya sudah memeriksa detail rekening."
                    checked={confirmed}
                    disabled={saving}
                    onCheckedChange={next => { setConfirmed(next === true); setError('') }}
                  />
                </div>
              </div>
            </section>
          )}
        </BottomSheetForm>
      ) : (
        <div className={styles.state}>
          {status === 'loading'
            ? <p role="status">Memuat pengaturan Tanda Kasih…</p>
            : <>
                <p role="alert">Pengaturan Tanda Kasih belum bisa dimuat.</p>
                <Button variant="secondary" onClick={() => { setStatus('loading'); setRetry(value => value + 1) }}>Coba lagi</Button>
              </>}
        </div>
      )}
    </BottomSheet>
  )
}
