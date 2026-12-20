import type { CompanySummary } from '../api/types.ts'

type CompanyLabelProps = {
  company: CompanySummary
  /** The signed-in user's company. */
  ownId: string
}

export function CompanyLabel({ company, ownId }: CompanyLabelProps) {
  return (
    <span>
      {company.name}
      {company.id === ownId && ' (your company)'}
    </span>
  )
}
