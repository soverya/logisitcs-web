const prefix = (companyId: string) => `draft:${companyId}:`

export const draftKey = (companyId: string, form: string) => prefix(companyId) + form

export type Draft = Record<string, string>

export function readDraft(storage: Storage, key: string): Draft | null {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null') as Draft | null
  } catch {
    return null
  }
}

export function deleteDrafts(storage: Storage, companyId: string) {
  for (const key of Object.keys(storage)) {
    if (key.startsWith(prefix(companyId))) storage.removeItem(key)
  }
}
