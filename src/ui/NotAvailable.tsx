import { ButtonLink } from './Button.tsx'
import styles from './DataState.module.css'

type NotAvailableProps = { title: string; to: string; linkLabel: string }

/** The API does not say whether an item is missing or hidden, so this names both. */
export function NotAvailable({ title, to, linkLabel }: NotAvailableProps) {
  return (
    <div className={styles.message}>
      <title>{`${title} · Freight exchange`}</title>
      <h1>{title}</h1>
      <p>Not found, or not available to your company.</p>
      <ButtonLink to={to}>{linkLabel}</ButtonLink>
    </div>
  )
}
