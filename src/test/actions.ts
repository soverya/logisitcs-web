import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

/** Presses an action and returns its confirmation dialog. */
export async function ask(action: string) {
  await userEvent.click(await screen.findByRole('button', { name: action }))
  return screen.getByRole('dialog')
}

/** Presses an action and confirms it. */
export async function confirm(action: string, confirmLabel: string) {
  const dialog = await ask(action)
  await userEvent.click(within(dialog).getByRole('button', { name: confirmLabel }))
}
