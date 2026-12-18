'use client'

import { useEffect, useImperativeHandle, useRef, type ComponentProps, type MouseEvent, type SyntheticEvent } from 'react'

import { cn } from '@/utils/classNames'

import { closesOnClick, type DialogCloseOnClick, type DialogPress } from './closesOnClick'
import { showModal } from './showModal'

type DialogVariant = 'window' | 'plain'

type DialogName = { 'aria-labelledby': string; 'aria-label'?: never } | { 'aria-label': string; 'aria-labelledby'?: never }

type DialogProps = Omit<ComponentProps<'dialog'>, 'open' | 'onClose' | 'aria-label' | 'aria-labelledby'> &
  DialogName & {
    open: boolean
    onClose: (event: SyntheticEvent<HTMLDialogElement>) => void
    // Pass it when a click opens the dialog: Safari does not focus a clicked button.
    returnFocusTo?: () => HTMLElement | null | undefined
    variant?: DialogVariant
    closeOnClick?: DialogCloseOnClick
  }

const variants: Record<DialogVariant, string> = {
  window:
    'w-[min(550px,92vw)] max-h-[88dvh] p-0 overscroll-contain bg-pad text-ink border-3 border-border rounded-dialog shadow-pixel-xl open:motion-safe:animate-rise backdrop:bg-backdrop backdrop:backdrop-blur-xs',
  plain: '',
}

const pressOf = (event: MouseEvent<HTMLDialogElement>): DialogPress => ({
  box: event.currentTarget.getBoundingClientRect(),
  point: { x: event.clientX, y: event.clientY, onDialog: event.target === event.currentTarget },
})

export const Dialog = ({
  open,
  onClose,
  returnFocusTo,
  variant = 'window',
  closeOnClick = 'backdrop',
  className,
  ref,
  onPointerDown,
  onClick,
  ...props
}: DialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<Element | null>(null)
  const pressRef = useRef<DialogPress | null>(null)

  useImperativeHandle(ref, () => dialogRef.current as HTMLDialogElement, [])

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (open && !dialog.open) {
      openerRef.current = document.activeElement
      showModal(dialog)
    }

    if (!open && dialog.open) dialog.close()
  }, [open])

  const handleClose = (event: SyntheticEvent<HTMLDialogElement>) => {
    const target = returnFocusTo?.() ?? openerRef.current

    if (target instanceof HTMLElement && target !== document.body && target.isConnected) target.focus({ preventScroll: true })
    onClose(event)
  }

  const handlePointerDown: DialogProps['onPointerDown'] = (event) => {
    onPointerDown?.(event)
    pressRef.current = pressOf(event)
  }

  const handleClick: DialogProps['onClick'] = (event) => {
    onClick?.(event)

    const press = pressRef.current

    pressRef.current = null
    if (event.defaultPrevented) return
    if (closesOnClick(closeOnClick, press, pressOf(event))) requestClose(event.currentTarget)
  }

  return (
    <dialog
      {...props}
      ref={dialogRef}
      className={cn(variants[variant], className)}
      onClose={handleClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    />
  )
}

// Safari before 18.4 has no `requestClose()`, which fires a cancelable `cancel` first.
const requestClose = (dialog: HTMLDialogElement) => {
  if (typeof dialog.requestClose === 'function') dialog.requestClose()
  else dialog.close()
}
