import { useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { errorMessage, isStaleItemError } from '../api/errors.ts'
import { Button } from './Button.tsx'
import { ConfirmDialog } from './ConfirmDialog.tsx'

type ConfirmActionProps = Pick<
  ComponentProps<typeof Button>,
  'variant' | 'aria-label' | 'aria-describedby'
> & {
  /** The text of the button. */
  label: string
  title: string
  confirmLabel: string
  /** States the consequence of the action. */
  children: ReactNode
  run: () => Promise<unknown>
  /** Reports why the item's state or owner ruled the action out, and clears it on a new attempt. */
  onProblem: (message: string | undefined) => void
  /** Words a refusal. Defaults to the general message. */
  explain?: (error: unknown) => string
}

/** A button that asks for confirmation before it runs. */
export function ConfirmAction({
  label,
  title,
  confirmLabel,
  children,
  run,
  onProblem,
  explain = errorMessage,
  ...button
}: ConfirmActionProps) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const ref = useRef<HTMLButtonElement>(null)

  function ask() {
    onProblem(undefined)
    setError(undefined)
    setOpen(true)
  }

  async function confirm() {
    // The button may disappear with the item's new status, so focus goes to what surrounds it.
    const region = ref.current?.closest<HTMLElement>('[tabindex="-1"]')
    const close = () =>
      flushSync(() => {
        setBusy(false)
        setOpen(false)
      })
    setBusy(true)
    setError(undefined)
    try {
      await run()
      close()
      region?.focus({ preventScroll: true })
    } catch (failure) {
      if (isStaleItemError(failure)) {
        close()
        onProblem(explain(failure))
      } else {
        setBusy(false)
        setError(explain(failure))
      }
    }
  }

  return (
    <>
      <Button {...button} ref={ref} onClick={ask}>
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        title={title}
        confirmLabel={confirmLabel}
        busy={busy}
        error={error}
        onConfirm={() => void confirm()}
        onClose={() => setOpen(false)}
      >
        {children}
      </ConfirmDialog>
    </>
  )
}
