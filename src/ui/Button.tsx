import type { ComponentProps, MouseEvent } from 'react'
import { Link } from 'react-router'
import styles from './Button.module.css'
import { cx } from './cx.ts'

type Variant = 'primary' | 'card' | 'quiet'

type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant
  /** The action is running: the button keeps focus but ignores presses. */
  busy?: boolean
}

export function Button({
  variant = 'quiet',
  busy = false,
  type = 'button',
  className,
  onClick,
  ...props
}: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (busy) event.preventDefault()
    else onClick?.(event)
  }

  return (
    <button
      {...props}
      type={type}
      className={cx(styles.button, styles[variant], className)}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={handleClick}
    />
  )
}

export function ButtonLink({
  variant = 'quiet',
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={cx(styles.button, styles[variant], className)} />
}
