import { useEffect, useRef, useState } from 'react'

export type CopyOutcome = 'copied' | 'selected'

const NOTE_MS = 2500

const selectContents = (element: HTMLElement) => {
  const selection = window.getSelection()

  if (!selection) return

  const range = document.createRange()

  range.selectNodeContents(element)
  selection.removeAllRanges()
  selection.addRange(range)
}

export const useCopyEmail = (email: string) => {
  const [outcome, setOutcome] = useState<CopyOutcome>()
  const addressRef = useRef<HTMLAnchorElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email)
      setOutcome('copied')
    } catch {
      if (addressRef.current) selectContents(addressRef.current)
      setOutcome('selected')
    }

    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOutcome(undefined), NOTE_MS)
  }

  return { outcome, addressRef, copy }
}
