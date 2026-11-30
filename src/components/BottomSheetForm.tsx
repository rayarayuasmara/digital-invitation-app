import type { ComponentPropsWithoutRef } from 'react'
import { Button } from '@/components/arc/button/button'

type Props = Omit<ComponentPropsWithoutRef<'form'>, 'aria-busy'> & {
  submitLabel: string
  busy: boolean
  error?: string
}

/** Standard dashboard form layout for the scrollable body of a BottomSheet. */
export function BottomSheetForm({ submitLabel, busy, error, className, children, ...props }: Props) {
  return (
    <form {...props} className={className ? `ios-form ${className}` : 'ios-form'} aria-busy={busy}>
      {children}
      <div className="ios-form-save">
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button type="submit" variant="accent" size="xl" fullWidth loading={busy}>{submitLabel}</Button>
      </div>
    </form>
  )
}
