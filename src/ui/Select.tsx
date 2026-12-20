import type { ComponentProps } from 'react'
import styles from './control.module.css'
import { cx } from './cx.ts'

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select {...props} className={cx(styles.control, styles.select, className)} />
}
