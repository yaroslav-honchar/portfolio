import { useEffect, useRef, useState, type MouseEvent, type SyntheticEvent } from 'react'

import { wrapFocus } from '@/utils/focusWrap'

import { isPlainClick } from '../utils/isPlainClick'

// The `max-tablet:` breakpoint of globals.css.
const MENU_NARROW_QUERY = '(max-width: 880px)'
const MENU_CLOSING_CLASS = 'closing'

// Setting the current hash again does not scroll.
const goTo = (hash: string) => {
  if (location.hash === hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  else location.hash = hash
}

export const useMenuPanel = () => {
  const [isOpen, setIsOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const afterCloseRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const narrow = matchMedia(MENU_NARROW_QUERY)

    const onWiden = () => {
      if (!narrow.matches) dialogRef.current?.close()
    }

    const onKey = (e: KeyboardEvent) => {
      const dialog = dialogRef.current

      if (e.key !== 'Tab' || !dialog) return
      const controls = [...dialog.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)')]
      const target = wrapFocus(controls.length, controls.indexOf(document.activeElement as HTMLElement), e.shiftKey)

      if (target === null) return
      e.preventDefault()
      controls[target].focus()
    }

    narrow.addEventListener('change', onWiden)
    document.addEventListener('keydown', onKey)

    return () => {
      narrow.removeEventListener('change', onWiden)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen])

  const open = () => setIsOpen(true)

  const requestClose = (after?: () => void) => {
    const dialog = dialogRef.current

    if (!dialog?.open) return
    if (after) afterCloseRef.current = after
    if (dialog.classList.contains(MENU_CLOSING_CLASS)) return
    dialog.classList.add(MENU_CLOSING_CLASS)
    // `getAnimations` flushes the style, so the slide-out just started is among them.
    Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished)).then(() => {
      if (dialog.open) dialog.close()
    })
  }

  const onCancel = (e: SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault()
    requestClose()
  }

  const onClose = (e: SyntheticEvent<HTMLDialogElement>) => {
    e.currentTarget.classList.remove(MENU_CLOSING_CLASS)
    setIsOpen(false)
    const after = afterCloseRef.current

    afterCloseRef.current = null
    after?.()
  }

  const onClick = (e: MouseEvent<HTMLDialogElement>) => {
    const link = e.target instanceof Element ? e.target.closest('a') : null

    if (!link?.hash || !isPlainClick(e)) return
    e.preventDefault()
    requestClose(() => goTo(link.hash))
  }

  // Safari does not focus a clicked button, so the dialog cannot return focus on its own.
  const returnFocusTo = () => toggleRef.current

  const dialogProps = { open: isOpen, onCancel, onClose, onClick, returnFocusTo }

  return { isOpen, toggleRef, dialogRef, open, requestClose, dialogProps }
}
