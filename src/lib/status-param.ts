import { useSearchParams } from 'react-router'

/** A status held in the URL. Anything invalid counts as the default, which is left out. */
export function useStatusParam<T extends string>(
  name: string,
  statuses: readonly T[],
  fallback: NoInfer<T>,
) {
  const [params, setParams] = useSearchParams()
  const status = statuses.find((value) => value === params.get(name)) ?? fallback

  function setStatus(next: T) {
    setParams((current) => {
      const updated = new URLSearchParams(current)
      if (next === fallback) updated.delete(name)
      else updated.set(name, next)
      return updated
    })
  }
  return [status, setStatus] as const
}
