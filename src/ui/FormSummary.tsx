import type { ReactNode } from 'react'
import styles from './FormSummary.module.css'

/** The problem with a form as a whole, shown above its fields. */
export function FormSummary({ children }: { children: ReactNode }) {
  return (
    children && (
      <div role="alert" className={styles.summary}>
        {children}
      </div>
    )
  )
}
