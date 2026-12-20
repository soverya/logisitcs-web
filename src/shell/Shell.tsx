import { Link, NavLink, Outlet } from 'react-router'
import { SessionNotice } from '../session/SessionNotice.tsx'
import { ButtonLink } from '../ui/Button.tsx'
import { cx } from '../ui/cx.ts'
import { AccountMenu } from './AccountMenu.tsx'
import styles from './Shell.module.css'
import { useDisclosure } from './useDisclosure.ts'

const DESTINATIONS = [
  { to: '/', label: 'Find listings' },
  { to: '/my/listings', label: 'My listings' },
  { to: '/my/offers', label: 'My offers' },
  { to: '/bookings', label: 'Bookings' },
]

export function Shell() {
  const { open, toggleRef, regionRef, toggle, close } = useDisclosure()

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <header className={styles.topbar}>
        <button
          ref={toggleRef}
          type="button"
          className={styles.menuToggle}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={toggle}
        >
          Menu
        </button>
        <Link to="/" className={styles.wordmark}>
          Freight exchange
        </Link>
        <div role="group" aria-label="Post" className={styles.post}>
          <ButtonLink variant="card" to="/listings/new?kind=CARGO" aria-label="Post cargo">
            <PlusIcon />
            <span className={styles.long}>Post cargo</span>
            <span className={styles.short}>Cargo</span>
          </ButtonLink>
          <ButtonLink variant="card" to="/listings/new?kind=CAPACITY" aria-label="Post capacity">
            <PlusIcon />
            <span className={styles.long}>Post capacity</span>
            <span className={styles.short}>Capacity</span>
          </ButtonLink>
        </div>
        <AccountMenu />
      </header>
      <nav
        ref={regionRef}
        id="navigation"
        aria-label="Main"
        className={cx(styles.sidebar, open && styles.open)}
      >
        <ul>
          {DESTINATIONS.map(({ to, label }) => (
            <li key={to}>
              <NavLink to={to} end={to === '/'} onClick={close}>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main id="main" tabIndex={-1} className={styles.main}>
        <SessionNotice />
        <Outlet />
      </main>
    </div>
  )
}

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
