'use client'

import { createContext, useContext } from 'react'

import type { CaseSlug } from '@/content'

type CaseDialogContextValue = {
  dialogOpen: boolean
  current: CaseSlug
  // Pass `opener` from a click: Safari does not focus a clicked button, so focus could not return to it.
  openProject: (slug: CaseSlug, opener?: HTMLElement) => void
  dialogClosed: () => void
  opener: () => HTMLElement | null
}

export const CaseDialogContext = createContext<CaseDialogContextValue | null>(null)

export const useCaseDialog = () => {
  const ctx = useContext(CaseDialogContext)

  if (!ctx) throw new Error('useCaseDialog must be used inside <CaseDialogProvider>')
  return ctx
}
