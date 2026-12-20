import { useServices } from '../services/services.ts'
import { useIdentity } from '../session/session-context.ts'
import { Button } from '../ui/Button.tsx'
import styles from './AccountMenu.module.css'
import { useDisclosure } from './useDisclosure.ts'

export function AccountMenu() {
  const identity = useIdentity()
  const { signOut } = useServices()
  const { open, toggleRef, regionRef, toggle } = useDisclosure()

  return (
    <div className={styles.account}>
      <button
        ref={toggleRef}
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-controls="account"
        onClick={toggle}
      >
        <span className={styles.company}>{identity.companyName}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      </button>
      <section
        ref={regionRef}
        id="account"
        aria-label="Account"
        hidden={!open}
        className={styles.panel}
      >
        <p className={styles.email}>{identity.email}</p>
        <Button onClick={signOut}>Sign out</Button>
      </section>
    </div>
  )
}
