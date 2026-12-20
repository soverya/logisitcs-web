import { cx } from './cx.ts'
import styles from './StatusBadge.module.css'
import { STATUSES, type Status, type Tone } from './statuses.ts'

// The shape differs per tone, so the badge does not rely on colour.
const SHAPES: Record<Tone, string> = {
  live: 'M8 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
  agreed: 'm3.5 8.5 3 3 6-7',
  closed: 'M4 8h8',
}

export function StatusBadge({ status }: { status: Status }) {
  const { label, tone } = STATUSES[status]
  return (
    <span className={cx(styles.badge, styles[tone])}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path
          d={SHAPES[tone]}
          fill={tone === 'live' ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {label}
    </span>
  )
}
