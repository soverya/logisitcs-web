import { QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test, vi } from 'vitest'
import { server } from '../test/server.ts'
import { createApiClient } from './client.ts'
import { createQueryClient } from './query-client.ts'

type Item = { status: string }

function setup() {
  const onSessionRejected = vi.fn()
  const api = createApiClient({ getToken: () => 't', onSessionRejected })

  function Probe() {
    const item = useQuery({
      queryKey: ['item', 1],
      queryFn: ({ signal }) => api.get<Item>('/api/v1/item/1', { signal }),
    })
    const other = useQuery({
      queryKey: ['other'],
      queryFn: ({ signal }) => api.get<Item>('/api/v1/other', { signal }),
    })
    const action = useMutation({
      mutationFn: () => api.post('/api/v1/item/1/accept'),
      meta: { affects: [['item', 1]] },
    })
    return (
      <>
        <p>item: {item.data?.status ?? item.error?.name}</p>
        <p>other: {other.data?.status}</p>
        <button onClick={() => action.mutate()}>Accept</button>
      </>
    )
  }

  render(
    <QueryClientProvider client={createQueryClient()}>
      <Probe />
    </QueryClientProvider>,
  )
  return { onSessionRejected }
}

function serveItem(outcome: () => Response) {
  let status = 'PENDING'
  let otherReads = 0
  server.use(
    http.get('/api/v1/item/1', () => HttpResponse.json({ status })),
    http.get('/api/v1/other', () => {
      otherReads += 1
      return HttpResponse.json({ status: 'same' })
    }),
    http.post('/api/v1/item/1/accept', () => {
      status = 'WITHDRAWN'
      return outcome()
    }),
  )
  return { otherReads: () => otherReads }
}

const fail = (status: number, code: string) => () =>
  HttpResponse.json({ error: { code, message: 'x' } }, { status })

test.each([
  ['409', fail(409, 'offer_not_pending')],
  ['403', fail(403, 'forbidden')],
  ['success', () => HttpResponse.json({})],
])('%s refetches the affected item and nothing else', async (_name, outcome) => {
  const { otherReads } = serveItem(outcome)
  setup()
  await screen.findByText('item: PENDING')
  await screen.findByText('other: same')

  await userEvent.click(screen.getByRole('button', { name: 'Accept' }))

  expect(await screen.findByText('item: WITHDRAWN')).toBeInTheDocument()
  expect(otherReads()).toBe(1)
})

test('a 401 on a query is reported once, without retries', async () => {
  let reads = 0
  serveItem(() => HttpResponse.json({}))
  server.use(
    http.get('/api/v1/item/1', () => {
      reads += 1
      return fail(401, 'token_expired')()
    }),
  )
  const { onSessionRejected } = setup()
  await screen.findByText('item: ApiError')
  await waitFor(() => expect(onSessionRejected).toHaveBeenCalledOnce())
  expect(reads).toBe(1)
})

test('polling pauses in hidden tabs and focus refetches', () => {
  expect(createQueryClient().getDefaultOptions().queries).toMatchObject({
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })
})
