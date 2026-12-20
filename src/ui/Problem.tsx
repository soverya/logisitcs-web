import { useEffect, useRef } from 'react'
import styles from './FormSummary.module.css'

/** Why an action was refused. Takes focus, since the button that was pressed may be gone. */
export function Problem({ message }: { message: string | undefined }) {
  const ref = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (message) ref.current?.focus()
  }, [message])

  return (
    message && (
      <p ref={ref} role="alert" tabIndex={-1} className={styles.summary}>
        {message}
      </p>
    )
  )
}
