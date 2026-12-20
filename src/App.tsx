import { QueryClientProvider } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { RouterProvider } from 'react-router/dom'
import { ServicesContext, type Services } from './services/services.ts'

type AppProps = {
  router: ComponentProps<typeof RouterProvider>['router']
  services: Services
}

export function App({ router, services }: AppProps) {
  return (
    <ServicesContext value={services}>
      <QueryClientProvider client={services.queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ServicesContext>
  )
}
