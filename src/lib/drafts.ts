import { useEffect, useState } from 'react'
import type { FieldPath, FieldPathValue, FieldValues, UseFormReturn } from 'react-hook-form'
import { useServices } from '../services/services.ts'
import { useIdentity } from '../session/session-context.ts'
import { draftKey, readDraft, type Draft } from './draft-storage.ts'

/**
 * Keeps a form's unsaved input in this browser, so it survives the session ending. `fields` are
 * the text fields to keep, by their dotted names.
 */
export function useFormDraft<T extends FieldValues, Output>(
  form: UseFormReturn<T, unknown, Output>,
  name: string,
  fields: readonly FieldPath<T>[],
) {
  const { drafts } = useServices()
  const key = draftKey(useIdentity().companyId, name)
  const [draft] = useState(() => readDraft(drafts, key))
  const [discarded, setDiscarded] = useState(false)

  useEffect(() => {
    for (const field of fields) {
      const value = draft?.[field]
      if (value !== undefined) {
        // The stored value was read from this same field.
        form.setValue(field, value as FieldPathValue<T, typeof field>, { shouldDirty: true })
      }
    }
    return form.subscribe({
      formState: { values: true, isDirty: true },
      callback: ({ isDirty }) => {
        if (isDirty === false) return drafts.removeItem(key)
        const values: Draft = {}
        for (const field of fields) {
          if (form.getFieldState(field).isDirty) values[field] = form.getValues(field)
        }
        if (Object.keys(values).length > 0) drafts.setItem(key, JSON.stringify(values))
        else drafts.removeItem(key)
      },
    })
  }, [draft, drafts, fields, form, key])

  const clear = () => drafts.removeItem(key)

  return {
    /** Earlier input was put back into the form. */
    restored: draft !== null && !discarded,
    /** Forget the saved input, once it has been submitted. */
    clear,
    /** Go back to the form's original values. */
    discard: () => {
      form.reset()
      clear()
      setDiscarded(true)
    },
  }
}
