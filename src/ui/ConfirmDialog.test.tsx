import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, test, vi } from 'vitest'
import { Button } from './Button.tsx'
import { ConfirmDialog } from './ConfirmDialog.tsx'

function Example({ busy = false, onConfirm = () => {} }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>Accept</Button>
      <ConfirmDialog
        open={open}
        title="Accept this offer?"
        confirmLabel="Accept offer"
        busy={busy}
        error="This offer is no longer pending."
        onConfirm={onConfirm}
        onClose={() => setOpen(false)}
      >
        Accepting rejects the 3 other pending offers.
      </ConfirmDialog>
    </>
  )
}

const openDialog = () => userEvent.click(screen.getByRole('button', { name: 'Accept' }))

test('states the consequence and starts on the safe action', async () => {
  render(<Example />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await openDialog()
  expect(screen.getByRole('dialog', { name: 'Accept this offer?' })).toHaveAccessibleDescription(
    'Accepting rejects the 3 other pending offers.',
  )
  expect(screen.getByRole('button', { name: 'Go back' })).toHaveFocus()
  expect(screen.getByRole('alert')).toHaveTextContent('no longer pending')
})

test('Escape closes it and returns focus to the control that opened it', async () => {
  const onConfirm = vi.fn()
  render(<Example onConfirm={onConfirm} />)
  await openDialog()
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Accept' })).toHaveFocus()
  expect(onConfirm).not.toHaveBeenCalled()
})

test('confirms', async () => {
  const onConfirm = vi.fn()
  render(<Example onConfirm={onConfirm} />)
  await openDialog()
  await userEvent.click(screen.getByRole('button', { name: 'Accept offer' }))
  expect(onConfirm).toHaveBeenCalledOnce()
})

test('stays open while the action is running', async () => {
  render(<Example busy />)
  await openDialog()
  await userEvent.keyboard('{Escape}')
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})
