import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router'
import { safeNextPath } from './next-path.ts'
import { useSessionSnapshot } from './session-context.ts'

/** Lets signed-in users through; sends everyone else to sign-in, remembering the page. */
export function RequireSession() {
  const { session, ended } = useSessionSnapshot()
  const { pathname, search } = useLocation()
  if (session) return <Outlet />

  const next = `?next=${encodeURIComponent(pathname + search)}`
  return (
    <Navigate to={{ pathname: '/sign-in', search: ended === 'signed-out' ? '' : next }} replace />
  )
}

/** Sign-in and registration. Signing in leads on to the remembered page. */
export function PublicOnly() {
  const { session } = useSessionSnapshot()
  const [params] = useSearchParams()
  return session ? <Navigate to={safeNextPath(params.get('next'))} replace /> : <Outlet />
}
