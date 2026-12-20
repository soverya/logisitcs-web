import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { CompanyLabel } from './CompanyLabel.tsx'
import { Money } from './Money.tsx'
import { StatusBadge } from './StatusBadge.tsx'

test.each([
  ['REJECTED', 'Rejected'],
  ['OPEN', 'Open'],
  ['COMPLETED', 'Completed'],
] as const)('status %s reads as %s', (status, word) => {
  render(<StatusBadge status={status} />)
  expect(screen.getByText(word)).toBeInTheDocument()
})

test('money shows euros, or that there is no price', () => {
  const { rerender } = render(<Money cents={118000} />)
  expect(screen.getByText('€1,180.00')).toBeInTheDocument()
  rerender(<Money cents={null} />)
  expect(screen.getByText('No asking price')).toBeInTheDocument()
})

const company = { id: 'aaaa1111-0000', name: 'Baltic Haul', country: 'LT' }

test('the own company is labelled "your company"', () => {
  const { container } = render(<CompanyLabel company={company} ownId="aaaa1111-0000" />)
  expect(container).toHaveTextContent(/^Baltic Haul \(your company\)$/)
})

test('another company is shown by its name', () => {
  const { container } = render(<CompanyLabel company={company} ownId="bbbb2222-0000" />)
  expect(container).toHaveTextContent(/^Baltic Haul$/)
})
