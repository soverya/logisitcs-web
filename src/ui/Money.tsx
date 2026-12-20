import { formatMoney } from '../lib/money.ts'
import styles from './Money.module.css'

export function Money({ cents }: { cents: number | null }) {
  return <span className={cents === null ? styles.none : styles.amount}>{formatMoney(cents)}</span>
}
