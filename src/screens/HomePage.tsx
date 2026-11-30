import { useEffect, useMemo, useState } from 'react'
import { BadgeCheck, ChartPie, CircleArrowRight, MailX, Tag, UsersRound } from 'lucide-react'
import { InvitationAvatar } from '@/components/InvitationAvatar'
import { BottomSheet } from '@/components/arc/bottom-sheet/bottom-sheet'
import { Badge } from '@/components/arc/badge/badge'
import { Button, ButtonLink } from '@/components/arc/button/button'
import type { BadgeTone } from '@/components/arc/badge/badge'
import { Card } from '@/components/arc/card'
import { Gauge } from '@/components/arc/gauge/gauge'
import { ExpandableCard } from '@/components/arc/expandable-card/expandable-card'
import { UsageMeter } from '@/components/arc/usage-meter/usage-meter'
import { DonutChart, DonutChartCenter, DonutChartLegend, DonutChartPlot } from '@/components/charts/donut-chart'
import { DigitSwap } from '@/components/motion/digit-swap'
import { PageHeader } from '@/components/PageHeader'
import { isInvitationExpired, type DashboardData } from '@/lib/dashboard'
import { statusLabels } from '@/lib/guest-status'
import { confirmedHeadcount } from '@/lib/guests'
import { planName } from '@/lib/plans'
import { timeAgo } from '@/lib/notifications'
import { matches, type GuestStatus } from '@/screens/guests/guest-helpers'

type Props = {
  data: DashboardData
  /** Jump to the Tamu tab with a status filter already applied. */
  onOpenGuests: (status: GuestStatus) => void
  onOpenInvitation: () => void
  onOpenAccount: () => void
  onAddFirstGuest: () => void
  onOpenScanner?: () => void
}

const historyLabel = { checkin: statusLabels.check_in, hadir: statusLabels.hadir, absen: statusLabels.tidak_hadir }
const historyTone: Record<string, BadgeTone> = { checkin: 'info', hadir: 'success', absen: 'danger' }
const eventTimeZone = 'Asia/Jakarta'
const calendarDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: eventTimeZone, year: 'numeric', month: '2-digit', day: '2-digit',
})
const numberFormat = new Intl.NumberFormat('id-ID')

function formatDate(value: number) {
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: eventTimeZone,
  })
}

function calendarDay(value: number) {
  return Date.parse(calendarDate.format(value))
}

type RsvpKey = 'hadir' | 'absen' | 'pending'

type HistoryItem = {
  id: string
  kind: 'checkin' | 'hadir' | 'absen'
  at: string
  name: string
  confirmed: number | null
  invitation_type: 'digital' | 'cetak'
}

function HistoryList({ items }: { items: HistoryItem[] }) {
  return (
    <ol className="home-history-list">
      {items.map(item => (
        <li key={item.id} className="home-history-row">
          <InvitationAvatar name={item.name} invitationType={item.invitation_type} />
          <div className="home-history-copy">
            <p className="home-history-name">{item.name}</p>
            <div className="home-history-meta">
              <Badge size="sm" pill tone={historyTone[item.kind]}>{historyLabel[item.kind]}</Badge>
              {item.confirmed !== null && <Badge size="sm" pill>{numberFormat.format(item.confirmed)} orang</Badge>}
            </div>
          </div>
          <time className="home-history-time" dateTime={item.at}>{timeAgo(item.at)}</time>
        </li>
      ))}
    </ol>
  )
}

export function HomePage({ data, onOpenGuests, onOpenInvitation, onOpenAccount, onAddFirstGuest, onOpenScanner }: Props) {
  const { event, stats, guests, categories } = data
  const total = stats.total_guests
  const [now, setNow] = useState(Date.now)
  const [rsvpPinned, setRsvpPinned] = useState<string | null>(null)
  const [rsvpHover, setRsvpHover] = useState<string | null>(null)
  useEffect(() => {
    const update = () => setNow(Date.now())
    const timer = window.setInterval(update, 60_000)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', update)
    }
  }, [])

  /** Every RSVP reply and check-in, newest first, for the history list. */
  const history = useMemo(() => {
    const items: HistoryItem[] = []
    for (const g of guests) {
      if (g._rsvp_at && (g.rsvp_status === 'hadir' || g.rsvp_status === 'tidak_hadir' || g.rsvp_status === 'absen')) {
        const attending = g.rsvp_status === 'hadir'
        items.push({
          id: `rsvp:${g.id}`,
          kind: attending ? 'hadir' : 'absen',
          at: g._rsvp_at,
          name: g.group_name,
          confirmed: confirmedHeadcount(g),
          invitation_type: g.invitation_type === 'cetak' ? 'cetak' : 'digital',
        })
      }
      if (g._checkin_at) {
        items.push({
          id: `checkin:${g.id}`,
          kind: 'checkin',
          at: g._checkin_at,
          name: g.group_name,
          confirmed: null,
          invitation_type: g.invitation_type === 'cetak' ? 'cetak' : 'digital',
        })
      }
    }
    return items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
  }, [guests])

  const historyFeed = useMemo(() => history.slice(0, 10), [history])

  const orderedCategories = useMemo(
    () => [...categories].sort((a, b) => b.total - a.total),
    [categories],
  )

  const previewUrl = event?.preview_token
    ? `/pratinjau/${event.slug}/${event.preview_token}`
    : ''

  const fullNames = (event?.couple_name ?? '').split('&')
  const nicknames = [event?.groom_nickname, event?.bride_nickname]
    .map((nickname, index) => nickname?.trim() || fullNames[index]?.trim().split(/\s+/)[0])
    .filter(Boolean)
  const coupleName = nicknames.join(' & ') || event?.title || 'Acara'
  const sessionText = (event?.sessions ?? [])
    .filter(s => s.time_text)
    .map(s => `${s.name} ${s.time_text}`)
    .join(' · ')
  const tierLabel = planName(stats.tier || data.client.tier)
  const attending = guests.filter(guest => matches(guest, 'hadir'))
  const absent = guests.filter(guest => matches(guest, 'tidak_hadir')).length
  const responded = attending.length + absent
  const waitingForRsvp = guests.filter(guest => matches(guest, 'pending')).length
  const notMarked = guests.filter(guest => matches(guest, 'belum_terkirim')).length
  const checkedIn = guests.filter(guest => matches(guest, 'check_in')).length
  const missingHeadcount = attending.some(guest => confirmedHeadcount(guest) === null)
  const confirmed = attending.reduce((sum, guest) => sum + (confirmedHeadcount(guest) ?? 0), 0)
  const rsvpSegments: { id: RsvpKey; name: string; value: number; color: string }[] = [
    { id: 'hadir', name: statusLabels.hadir, value: attending.length, color: 'var(--rsvp-hadir)' },
    { id: 'absen', name: statusLabels.tidak_hadir, value: absent, color: 'var(--rsvp-tidak)' },
    { id: 'pending', name: statusLabels.pending, value: waitingForRsvp, color: 'var(--rsvp-pending)' },
  ]
  const quotaFree = Math.max(0, stats.max_quota - total)
  const published = Boolean(event?.published_at)
  const expired = isInvitationExpired(event, now)
  const eventDate = Date.parse(event?.event_date ?? '')
  const hasDate = Number.isFinite(eventDate)
  const daysUntil = hasDate ? (calendarDay(eventDate) - calendarDay(now)) / 86_400_000 : null
  const isEventDay = daysUntil === 0
  const datePassed = daysUntil !== null && daysUntil < 0
  const approaching = daysUntil !== null && daysUntil > 0 && daysUntil <= 7
  const dateStatus = isEventDay ? 'Hari ini' : datePassed ? 'Tanggal acara telah lewat' :
    daysUntil === null ? null : `${numberFormat.format(daysUntil)} hari lagi`

  const primaryAction = (() => {
    if (isEventDay && total > 0 && onOpenScanner) return {
      label: event?.scanner_code ? 'Buka pemindai tamu' : 'Siapkan pemindai tamu',
      run: onOpenScanner,
    }
    if (datePassed || (isEventDay && total > 0)) return {
      label: checkedIn ? 'Lihat daftar check-in' : 'Lihat daftar tamu',
      run: () => onOpenGuests(checkedIn ? 'check_in' : 'semua'),
    }
    if (expired) return { label: 'Tinjau undangan', run: onOpenInvitation }
    if (!total && quotaFree > 0) return { label: 'Tambah tamu pertama', run: onAddFirstGuest }
    if (!published) return { label: 'Siapkan publikasi', run: onOpenInvitation }
    if (approaching && waitingForRsvp) return { label: 'Tinjau RSVP', run: () => onOpenGuests('pending') }
    if (notMarked) return { label: 'Lanjutkan pembagian undangan', run: () => onOpenGuests('belum_terkirim') }
    if (waitingForRsvp) return { label: 'Tinjau RSVP', run: () => onOpenGuests('pending') }
    if (approaching && onOpenScanner) return { label: 'Siapkan pemindai tamu', run: onOpenScanner }
    if (attending.length) return { label: 'Lihat yang mengonfirmasi hadir', run: () => onOpenGuests('hadir') }
    return { label: 'Lihat daftar tamu', run: () => onOpenGuests('semua') }
  })()

  return (
    <div className="home-page">
      <PageHeader title="Beranda" subtitle={<p className="page-sub">Ringkasan acara</p>}
        account={{ name: data.client.name, onOpen: onOpenAccount }} />

      <div className="home-stack">
        {/* Hero: who the day is for, plus the two facts a host checks most. */}
        <Card variant="default" padding="md" className="home-hero">
          <div className="home-hero-layout">
            <div className="home-hero-top">
              <div className="home-hero-copy">
                <p className="home-hero-halo">Hari Berbahagia</p>
                <h2 className="home-hero-title">{coupleName}</h2>
              </div>
              <Badge size="md" pill tone={expired ? 'warning' : published ? 'success' : 'neutral'}>
                {expired ? 'Masa aktif berakhir' : published ? 'Live' : 'Undangan draf'}
              </Badge>
            </div>
            <div className="home-event-info">
              <ExpandableCard
                className="home-event-card"
                title={hasDate ? formatDate(eventDate) : 'Tanggal belum diatur'}
                description={dateStatus ?? 'Detail acara'}
              >
                <dl className="home-event-details">
                  {sessionText && (
                    <div>
                      <dt>Waktu</dt>
                      <dd>{sessionText}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Lokasi</dt>
                    <dd>{event?.location || '-'}</dd>
                  </div>
                </dl>
              </ExpandableCard>
            </div>

            <div className="home-hero-actions">
              <Button type="button" variant="accent" size="md" fullWidth onClick={primaryAction.run}>{primaryAction.label}</Button>
              {previewUrl && (
                <ButtonLink variant="secondary" size="md" fullWidth href={previewUrl} target="_blank" rel="noopener noreferrer">
                  <span>Pratinjau undangan<span className="sr-only"> (tab baru)</span></span>
                </ButtonLink>
              )}
            </div>
          </div>
        </Card>

        {total > 0 && (
          <div className="home-stats">
            <Card variant="default" padding="md" className="home-total" aria-labelledby="rsvp-title">
              <div className="home-tile-head">
                <h3 id="rsvp-title">Status RSVP</h3>
                <ChartPie size={18} strokeWidth={1.75} aria-hidden />
              </div>
              <div className={`home-total-chart${rsvpPinned ? ' is-pinned' : ''}`}>
                <DonutChart
                  segments={rsvpSegments}
                  label="Status RSVP tamu"
                  activeId={rsvpHover ?? rsvpPinned}
                  onActiveChange={setRsvpHover}
                  selectedId={rsvpPinned}
                  onSelect={id => setRsvpPinned(current => current === id ? null : id)}
                  formatValue={value => `${numberFormat.format(value)} undangan`}
                >
                  <DonutChartPlot className="home-total-plot">
                    <DonutChartCenter className="home-total-center">
                      {(segment) => (
                        <>
                          <span className="home-total-value">{numberFormat.format(segment?.value ?? responded)}</span>
                          <span className="home-total-caption">{segment?.name ?? 'Respons'}</span>
                        </>
                      )}
                    </DonutChartCenter>
                  </DonutChartPlot>
                  <DonutChartLegend
                    className="home-total-legend"
                    renderValue={segment => (
                      <>
                        <span className="home-legend-pct">{Math.round(segment.share * 100)}%</span>
                        <span className="home-legend-total">{numberFormat.format(segment.value)}</span>
                      </>
                    )}
                  />
                </DonutChart>
              </div>
            </Card>

            <div className="home-stats-side">
              <Card variant="default" padding="md" className="home-invites" aria-labelledby="invites-title">
                <div className="home-invites-head">
                  <div className="home-tile-head">
                    <h3 id="invites-title">Konfirmasi hadir</h3>
                    <UsersRound size={20} strokeWidth={1.75} aria-hidden />
                  </div>
                  <div className="home-invites-body">
                    <div className="home-invites-number">
                      {missingHeadcount ? (
                        <span className="home-invites-total">—</span>
                      ) : (
                        <DigitSwap className="home-invites-total" value={numberFormat.format(confirmed)} />
                      )}
                      {!missingHeadcount && <span className="home-invites-chip">orang</span>}
                    </div>
                    <p className="home-invites-caption">{missingHeadcount ? 'Data belum lengkap' : 'dari RSVP'}</p>
                  </div>
                </div>
              </Card>

              <Card
                variant="default"
                padding="md"
                className="home-unshared"
                onClick={() => onOpenGuests('belum_terkirim')}
                ariaLabel="Lihat undangan yang belum dibagikan"
              >
                <div className="home-invites-head">
                  <div className="home-tile-head">
                    <h3>{statusLabels.belum_terkirim}</h3>
                    <MailX size={20} strokeWidth={1.75} aria-hidden />
                  </div>
                  <div className="home-invites-body">
                    <div className="home-invites-number">
                      <DigitSwap className="home-invites-total" value={numberFormat.format(notMarked)} />
                    </div>
                    <p className="home-invites-caption">Undangan</p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
        {/* Plan quota, with the current package and an upgrade path. */}
        <Card variant="default" padding="md" className="home-quota-card" aria-labelledby="quota-card-title">
          <div className="home-quota-card-body">
            <div className="home-quota-card-copy">
              <h3 id="quota-card-title">Undangan dibuat</h3>
              <p className="home-quota-card-line">
                <b>{total.toLocaleString('id-ID')}</b>
              </p>
              <p className="home-quota-card-note">
                Sisa {quotaFree.toLocaleString('id-ID')} dari {stats.max_quota.toLocaleString('id-ID')} undangan
              </p>
              <ButtonLink className="home-quota-upgrade" variant="secondary" size="sm" href="/#paket">
                Lihat paket
              </ButtonLink>
            </div>
            <div className="home-quota-card-side">
              <Gauge
                value={total}
                max={stats.max_quota}
                label="Kuota undangan"
                detail={`${total.toLocaleString('id-ID')} dari ${stats.max_quota.toLocaleString('id-ID')}`}
              />
              {tierLabel && <Badge
                size="md"
                pill
                className="home-tier-badge"
                icon={<BadgeCheck size={14} strokeWidth={2} aria-hidden />}
              >
                {tierLabel}
              </Badge>}
            </div>
          </div>
        </Card>

        {/* Latest RSVP replies and check-ins. */}
        <Card variant="default" padding="md" className="home-history" aria-labelledby="history-title">
          <div className="home-card-head">
            <h3 id="history-title">Histori tamu</h3>
            {history.length > historyFeed.length && (
              <BottomSheet
                trigger={
                  <button type="button" className="home-link home-history-more">
                    Lihat semua
                    <CircleArrowRight size={16} strokeWidth={1.9} aria-hidden />
                  </button>
                }
                title="Histori tamu"
                description="Aktivitas RSVP dan check-in"
                closeLabel="Tutup histori tamu"
                detents={[0.9]}
              >
                <HistoryList items={history} />
              </BottomSheet>
            )}
          </div>
          {historyFeed.length === 0 ? (
            <p className="home-history-empty">Belum ada tamu yang RSVP atau check-in.</p>
          ) : (
            <HistoryList items={historyFeed} />
          )}
        </Card>

        {/* Guest categories, sized against the whole guest list. */}
        {orderedCategories.length > 0 && (
          <Card variant="default" padding="md" className="home-categories">
            <UsageMeter
              label="Kategori tamu"
              segments={orderedCategories.map(c => ({ id: c.category, label: c.category, value: c.total }))}
              limit={total}
              unit="tamu"
              decimals={0}
              composition
              caption={`tamu · ${orderedCategories.length} kategori`}
              action={<Tag size={18} strokeWidth={1.75} aria-hidden />}
            />
          </Card>
        )}

      </div>
    </div>
  )
}
