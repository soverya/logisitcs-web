import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'
import { expect, test } from 'vitest'
import { createServices, ServicesContext } from '../services/services.ts'
import { useSessionSnapshot } from '../session/session-context.ts'
import { buildSession } from '../test/fixtures.ts'
import { useFormDraft } from './drafts.ts'

const NAMES = ['origin.city', 'price'] as const

function Form() {
  const form = useForm({ defaultValues: { origin: { city: '' }, price: '100' } })
  const draft = useFormDraft(form, 'new-listing', NAMES)
  const dirty = form.formState.dirtyFields
  return (
    <form>
      <input aria-label="City" {...form.register('origin.city')} />
      <input aria-label="Price" {...form.register('price')} />
      <p>dirty: {JSON.stringify(dirty)}</p>
      {draft.restored && <button onClick={draft.discard}>Start again</button>}
      <button type="button" onClick={draft.clear}>
        Submitted
      </button>
    </form>
  )
}

/** Like RequireSession: the form goes away when the session does. */
function GuardedForm() {
  return useSessionSnapshot().session && <Form />
}

function open(services = signedIn()) {
  return render(
    <ServicesContext value={services}>
      <GuardedForm />
    </ServicesContext>,
  )
}

function signedIn(companyId = 'c1') {
  const services = createServices({ sessionStorage, localStorage })
  const session = buildSession()
  services.session.start({ ...session, identity: { ...session.identity, companyId } })
  return services
}

const city = () => screen.getByRole('textbox', { name: 'City' })

test('input is restored, and still counts as changed', async () => {
  const first = open()
  await userEvent.type(city(), 'Riga')
  first.unmount()

  open()
  expect(city()).toHaveValue('Riga')
  expect(screen.getByRole('textbox', { name: 'Price' })).toHaveValue('100')
  expect(screen.getByText('dirty: {"origin":{"city":true}}')).toBeInTheDocument()
})

test('a draft belongs to one company', async () => {
  const first = open()
  await userEvent.type(city(), 'Riga')
  first.unmount()
  open(signedIn('c2'))
  expect(city()).toHaveValue('')
})

test('a submitted or discarded draft is gone', async () => {
  const first = open()
  await userEvent.type(city(), 'Riga')
  await userEvent.click(screen.getByRole('button', { name: 'Submitted' }))
  first.unmount()
  const second = open()
  expect(city()).toHaveValue('')

  await userEvent.type(city(), 'Riga')
  second.unmount()
  open()
  await userEvent.click(screen.getByRole('button', { name: 'Start again' }))
  expect(city()).toHaveValue('')
  expect(localStorage).toHaveLength(0)
})

test('signing out deletes the drafts, losing the session does not', async () => {
  const services = signedIn()
  open(services)
  await userEvent.type(city(), 'Riga')
  localStorage.setItem('draft:c2:new-listing', '{}')

  act(() => services.session.reject('token-1'))
  expect(localStorage.getItem('draft:c1:new-listing')).toContain('Riga')

  act(() => services.session.start(signedIn().session.getSnapshot().session!))
  act(() => services.signOut())
  expect(localStorage.getItem('draft:c1:new-listing')).toBeNull()
  expect(localStorage.getItem('draft:c2:new-listing')).not.toBeNull()
})
