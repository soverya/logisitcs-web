import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../../api/errors.ts'
import { showSubmitError } from '../../lib/form-errors.ts'
import { useServices } from '../../services/services.ts'
import { requestSession } from '../../session/sign-in.ts'
import { Button } from '../../ui/Button.tsx'
import { CountrySelect } from '../../ui/CountrySelect.tsx'
import { Field } from '../../ui/Field.tsx'
import { FormSummary } from '../../ui/FormSummary.tsx'
import { Input } from '../../ui/Input.tsx'
import styles from './auth.module.css'

const PASSWORD_RULE = 'Use 10 to 128 characters.'

const schema = z.object({
  company_name: z
    .string()
    .trim()
    .min(1, 'Enter your company name.')
    .max(200, 'Use at most 200 characters.'),
  country: z.string().min(1, 'Choose a country.'),
  email: z.email('Enter an email address, like name@company.com.'),
  password: z.string().min(10, PASSWORD_RULE).max(128, PASSWORD_RULE),
})

export function RegisterPage() {
  const { api, session } = useServices()
  const { search } = useLocation()
  const [created, setCreated] = useState(false)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { company_name: '', country: '', email: '', password: '' },
  })
  const { errors, isSubmitting } = form.formState
  const signInLink = { pathname: '/sign-in', search }

  const submit = form.handleSubmit(async (values) => {
    try {
      await api.post('/api/v1/auth/register', values)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'email_already_registered') {
        form.setError('email', { type: 'taken' }, { shouldFocus: true })
      } else {
        showSubmitError(form, error, ['company_name', 'country', 'email', 'password'])
      }
      return
    }
    try {
      session.start(await requestSession(api, values))
    } catch {
      setCreated(true)
    }
  })

  return (
    <main className={styles.page}>
      <title>Create an account · Freight exchange</title>
      <h1>Create an account</h1>
      {created ? (
        <FormSummary>
          Your account was created, but signing in did not work.{' '}
          <Link to={signInLink}>Go to sign in</Link>
        </FormSummary>
      ) : (
        <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
          <FormSummary>{errors.root?.message}</FormSummary>
          <Field label="Company name" error={errors.company_name?.message}>
            {(control) => (
              <Input {...control} autoComplete="organization" {...form.register('company_name')} />
            )}
          </Field>
          <Field label="Company country" error={errors.country?.message}>
            {(control) => (
              <CountrySelect
                {...control}
                placeholder="Choose a country"
                {...form.register('country')}
              />
            )}
          </Field>
          <Field
            label="Email"
            error={
              errors.email?.type === 'taken' ? (
                <>
                  This email address already has an account.{' '}
                  <Link to={signInLink}>Sign in instead</Link>
                </>
              ) : (
                errors.email?.message
              )
            }
          >
            {(control) => (
              <Input
                {...control}
                type="email"
                autoComplete="username"
                {...form.register('email')}
              />
            )}
          </Field>
          <Field
            label="Password"
            hint={errors.password ? undefined : PASSWORD_RULE}
            error={errors.password?.message}
          >
            {(control) => (
              <Input
                {...control}
                type="password"
                autoComplete="new-password"
                {...form.register('password')}
              />
            )}
          </Field>
          <Button type="submit" variant="primary" busy={isSubmitting}>
            Create account
          </Button>
        </form>
      )}
      <p>
        Already have an account? <Link to={signInLink}>Sign in</Link>
      </p>
    </main>
  )
}
