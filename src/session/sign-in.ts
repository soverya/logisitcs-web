import type { ApiClient } from '../api/client.ts'
import type { Me, Token } from '../api/types.ts'
import type { Session } from './session-store.ts'

/** Exchanges credentials for a session. The session is complete or the call fails. */
export async function requestSession(
  api: ApiClient,
  credentials: { email: string; password: string },
): Promise<Session> {
  const token = await api.post<Token>('/api/v1/auth/token', credentials)
  const me = await api.get<Me>('/api/v1/me', { token: token.access_token })
  return {
    token: token.access_token,
    expiresAt: token.expires_at,
    identity: { companyId: me.company.id, companyName: me.company.name, email: me.user.email },
  }
}
