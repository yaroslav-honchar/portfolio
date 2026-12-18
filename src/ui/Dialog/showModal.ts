export const showModal = (dialog: HTMLDialogElement) => {
  if (dialog.open) return

  const root = document.documentElement

  // Before `showModal()`: an open dialog hides the page's scrollbar.
  root.style.setProperty('--scrollbar', `${innerWidth - root.clientWidth}px`)
  dialog.showModal()
}
