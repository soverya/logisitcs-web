import { MutationCache, QueryClient, type QueryKey } from '@tanstack/react-query'
import { ApiError, isStaleItemError } from './errors.ts'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Queries to refetch after the mutation succeeds, or is refused with `409` or `403`. */
      affects?: QueryKey[]
    }
  }
}

const MAX_RETRIES = 2

export function createQueryClient(): QueryClient {
  function refetchAffected(affects: QueryKey[] = []) {
    for (const queryKey of affects) void client.invalidateQueries({ queryKey })
  }

  const client = new QueryClient({
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _result, mutation) => refetchAffected(mutation.meta?.affects),
      onError: (error, _variables, _result, mutation) => {
        if (isStaleItemError(error)) refetchAffected(mutation.meta?.affects)
      },
    }),
    defaultOptions: {
      queries: {
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: true,
        // An answer from the API will not change on a retry; a lost connection might.
        retry: (failures, error) =>
          failures < MAX_RETRIES && error instanceof ApiError && error.code === 'network',
      },
    },
  })
  return client
}
