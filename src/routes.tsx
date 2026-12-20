import type { RouteObject } from 'react-router'
import { RegisterPage } from './features/auth/RegisterPage.tsx'
import { SignInPage } from './features/auth/SignInPage.tsx'
import { SearchPage } from './features/search/SearchPage.tsx'
import { NewListingPage } from './features/listings/NewListingPage.tsx'
import { ListingPage } from './features/listings/ListingPage.tsx'
import { EditListingPage } from './features/listings/EditListingPage.tsx'
import { MyListingsPage } from './features/listings/MyListingsPage.tsx'
import { MyOffersPage } from './features/offers/MyOffersPage.tsx'
import { BookingPage } from './features/bookings/BookingPage.tsx'
import { BookingsPage } from './features/bookings/BookingsPage.tsx'
import { PublicOnly, RequireSession } from './session/guards.tsx'
import { NotFoundPage } from './shell/NotFoundPage.tsx'
import { Shell } from './shell/Shell.tsx'

export const routes: RouteObject[] = [
  {
    element: <PublicOnly />,
    children: [
      { path: '/sign-in', element: <SignInPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <RequireSession />,
    children: [
      {
        element: <Shell />,
        children: [
          { path: '/', element: <SearchPage /> },
          { path: '/listings/new', element: <NewListingPage /> },
          { path: '/listings/:id', element: <ListingPage /> },
          { path: '/listings/:id/edit', element: <EditListingPage /> },
          { path: '/my/listings', element: <MyListingsPage /> },
          { path: '/my/offers', element: <MyOffersPage /> },
          { path: '/bookings', element: <BookingsPage /> },
          { path: '/bookings/:id', element: <BookingPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
