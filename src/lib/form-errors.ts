import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'
import { ApiError, errorMessage, mapFieldErrors } from '../api/errors.ts'

/**
 * Shows a failed submit on the form: `422` details beside their inputs, with focus on the first,
 * and anything else in the form's summary.
 */
export function showSubmitError<T extends FieldValues, Output>(
  form: UseFormReturn<T, unknown, Output>,
  error: unknown,
  formFields: readonly FieldPath<T>[],
) {
  const details = error instanceof ApiError ? error.details : []
  const { fields, summary } = mapFieldErrors(details, formFields)

  fields.forEach(({ field, message }, index) =>
    form.setError(field as FieldPath<T>, { type: 'server', message }, { shouldFocus: index === 0 }),
  )
  if (summary.length > 0) {
    form.setError('root', { message: summary.map(({ message }) => message).join(' ') })
  } else if (fields.length === 0) {
    form.setError('root', { message: errorMessage(error) })
  }
}
