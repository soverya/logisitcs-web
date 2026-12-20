import { Button } from './Button.tsx'
import styles from './RestoredDraft.module.css'

/** Says that a form starts with earlier, unsent input, and offers to drop it. */
export function RestoredDraft({ onDiscard }: { onDiscard: () => void }) {
  return (
    <div role="status" className={styles.restored}>
      <p>We restored what you entered earlier. Nothing has been sent.</p>
      <Button onClick={onDiscard}>Start again</Button>
    </div>
  )
}
