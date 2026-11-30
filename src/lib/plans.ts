// Harga sementara untuk katalog; kuota dan masa aktif yang berlaku ditegakkan oleh Supabase.
export const plans = [
  { code: 'free', name: 'Free', price: 0, guests: 30, activeDays: 60, graceDays: 7, available: true },
  { code: 'silver', name: 'Silver', price: 99_000, guests: 300, activeDays: 90, graceDays: 30, available: false },
  { code: 'gold', name: 'Gold', price: 199_000, guests: 1_000, activeDays: 180, graceDays: 90, available: false },
] as const

const id = new Intl.NumberFormat('id-ID')

export const planPrice = (price: number) => `Rp${id.format(price)}`
export const planCapacity = (guests: number) => `${id.format(guests)} tamu`
export const planDuration = (plan: Pick<(typeof plans)[number], 'activeDays' | 'graceDays'>) =>
  `Hingga ${plan.activeDays} hari sejak terbit, paling lambat H+${plan.graceDays}.`

export function planName(code: string) {
  return plans.find(plan => plan.code === code)?.name ?? (code === 'pro' ? 'Pro (lama)' : null)
}
