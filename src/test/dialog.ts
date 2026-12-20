// jsdom has <dialog> but not showModal() or close(). This copies the parts the app relies on:
// the open state, focus moving into the dialog, and focus going back when it closes.
const openers = new WeakMap<HTMLDialogElement, Element | null>()

HTMLDialogElement.prototype.showModal = function () {
  openers.set(this, document.activeElement)
  this.open = true
  this.querySelector<HTMLElement>('button, input, select, a[href]')?.focus()
}

HTMLDialogElement.prototype.close = function () {
  this.open = false
  const opener = openers.get(this)
  if (opener instanceof HTMLElement) opener.focus()
}
