import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <>
      <title>Page not found · Freight exchange</title>
      <h1>Page not found</h1>
      <p>There is no page at this address.</p>
      <Link to="/">Go to Find listings</Link>
    </>
  )
}
