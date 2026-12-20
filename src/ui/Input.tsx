import type { ComponentProps } from 'react'
import styles from './control.module.css'
import { cx } from './cx.ts'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input {...props} className={cx(styles.control, className)} />
}
