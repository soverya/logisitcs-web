import { useEffect, useRef, useState } from 'react'

/** A button that shows and hides a region. Escape closes it and returns focus to the button. */
export function useDisclosure() {
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const regionRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    function onPointerDown({ target }: PointerEvent) {
      const inside = [toggleRef, regionRef].some((ref) => ref.current?.contains(target as Node))
      if (!inside) setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  return {
    open,
    toggleRef,
    regionRef,
    toggle: () => setOpen((current) => !current),
    close: () => setOpen(false),
  }
}
