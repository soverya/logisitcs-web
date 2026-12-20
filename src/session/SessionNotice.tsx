import { useEffect, useState, type SubmitEvent } from 'react'
import { errorMessage } from '../api/errors.ts'
import { useServices } from '../services/services.ts'
import { Button } from '../ui/Button.tsx'
import { Field } from '../ui/Field.tsx'
import { Input } from '../ui/Input.tsx'
import { useSession } from './session-context.ts'
import styles from './SessionNotice.module.css'
import { requestSession } from './sign-in.ts'

const WARNING_MS = 2 * 60_000

/** Warns shortly before the token runs out, and lets the user sign in again without leaving. */
export function SessionNotice() {
  const { token, expiresAt } = useSession()
  const [endingToken, setEndingToken] = useState<string>()

  useEffect(() => {
    const delay = new Date(expiresAt).getTime() - WARNING_MS - Date.now()
    const timer = setTimeout(() => setEndingToken(token), Math.max(0, delay))
    return () => clearTimeout(timer)
  }, [token, expiresAt])

  return <div role="status">{endingToken === token && <SignInAgain key={token} />}</div>
}

function SignInAgain() {
  const { api, session } = useServices()
  const { email } = useSession().identity
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = new FormData(event.currentTarget).get('password') as string
    setBusy(true)
    setError(undefined)
    try {
      session.start(await requestSession(api, { email, password }))
    } catch (failure) {
      setError(errorMessage(failure))
      setBusy(false)
    }
  }

  return (
    <section aria-label="Session" className={styles.notice}>
      <p>Your session ends soon. Sign in again to stay on this page.</p>
      {open ? (
        <form className={styles.form} onSubmit={(event) => void submit(event)}>
          <p>Signing in as {email}</p>
          <Field label="Password">
            {(control) => (
              <Input
                {...control}
                name="password"
                type="password"
                autoComplete="current-password"
                required
                autoFocus
              />
            )}
          </Field>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <Button type="submit" variant="primary" busy={busy}>
            Sign in
          </Button>
        </form>
      ) : (
        <Button onClick={() => setOpen(true)}>Sign in again</Button>
      )}
    </section>
  )
}
