import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { z } from 'zod'
import { showSubmitError } from '../../lib/form-errors.ts'
import { useServices } from '../../services/services.ts'
import { useSessionSnapshot } from '../../session/session-context.ts'
import { requestSession } from '../../session/sign-in.ts'
import { Button } from '../../ui/Button.tsx'
import { Field } from '../../ui/Field.tsx'
import { FormSummary } from '../../ui/FormSummary.tsx'
import { Input } from '../../ui/Input.tsx'
import styles from './auth.module.css'

const schema = z.object({
  email: z.email('Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
})

export function SignInPage() {
  const { api, session } = useServices()
  const { ended } = useSessionSnapshot()
  const { search } = useLocation()
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  })
  const { errors, isSubmitting } = form.formState

  // Starting the session makes PublicOnly lead on to the page the user came from.
  const submit = form.handleSubmit(async (credentials) => {
    try {
      session.start(await requestSession(api, credentials))
    } catch (error) {
      showSubmitError(form, error, ['email', 'password'])
    }
  })

  return (
    <main className={styles.page}>
      <title>Sign in · Freight exchange</title>
      <h1>Sign in</h1>
      {ended === 'expired' && (
        <p role="status">Your session has ended. Sign in again to continue where you were.</p>
      )}
      <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
        <FormSummary>{errors.root?.message}</FormSummary>
        <Field label="Email" error={errors.email?.message}>
          {(control) => (
            <Input {...control} type="email" autoComplete="username" {...form.register('email')} />
          )}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(control) => (
            <Input
              {...control}
              type="password"
              autoComplete="current-password"
              {...form.register('password')}
            />
          )}
        </Field>
        <Button type="submit" variant="primary" busy={isSubmitting}>
          Sign in
        </Button>
      </form>
      <p>
        New here? <Link to={{ pathname: '/register', search }}>Create an account</Link>
      </p>
    </main>
  )
}
