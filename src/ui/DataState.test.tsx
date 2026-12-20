import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { ApiError } from '../api/errors.ts'
import { createQueryClient } from '../api/query-client.ts'
import { DataState } from './DataState.tsx'

/** Answers each load only when the test says so. */
function setup() {
  let settle: { resolve: (rows: string[]) => void; reject: (error: Error) => void }
  const queryFn = () =>
    new Promise<string[]>((resolve, reject) => {
      settle = { resolve, reject }
    })

  function Example() {
    const query = useQuery({ queryKey: ['rows'], queryFn })
    return (
      <>
        <DataState
          query={query}
          label="bookings"
          isEmpty={(rows) => rows.length === 0}
          empty={<p>Accepted offers appear here.</p>}
        >
          {(rows) => <p>{rows.join(', ')}</p>}
        </DataState>
        <button onClick={() => void query.refetch()}>Poll</button>
      </>
    )
  }
  render(
    <QueryClientProvider client={createQueryClient()}>
      <Example />
    </QueryClientProvider>,
  )
  return {
    resolve: (rows: string[]) => settle.resolve(rows),
    reject: () =>
      settle.reject(new ApiError({ status: 500, code: 'internal', message: 'raw API text' })),
  }
}

test('cycles through loading, error, loading again on retry, empty and full', async () => {
  const load = setup()
  expect(screen.getByRole('status')).toHaveTextContent('Loading bookings')

  load.reject()
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load bookings')
  expect(screen.queryByText(/raw API text/)).not.toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(screen.getByRole('status')).toHaveTextContent('Loading bookings')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()

  load.resolve([])
  expect(await screen.findByText('Accepted offers appear here.')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Poll' }))
  load.resolve(['Riga', 'Vilnius'])
  expect(await screen.findByText('Riga, Vilnius')).toBeInTheDocument()
})

test('a failed refresh keeps the data on screen with a note', async () => {
  const load = setup()
  load.resolve(['Riga'])
  await screen.findByText('Riga')

  await userEvent.click(screen.getByRole('button', { name: 'Poll' }))
  load.reject()
  expect(await screen.findByText(/Could not refresh bookings/)).toBeInTheDocument()
  expect(screen.getByText('Riga')).toBeInTheDocument()
})
