'use client'

import { useRef } from 'react'

import { caseList, findCase } from '@/content'
import { Button } from '@/ui/Button'
import { Dialog } from '@/ui/Dialog'
import { Icon } from '@/ui/Icon'
import { IconButton } from '@/ui/IconButton'

import { casePresentation } from '../constants/casePresentation'
import { useCaseDialog } from '../hooks/useCaseDialog'
import { useScrollToTop } from '../hooks/useScrollToTop'
import { nextCase } from '../utils/nextCase'
import { DemoStage } from './DemoStage'

export const CaseDialog = () => {
  const { dialogOpen, current, openProject, dialogClosed, opener } = useCaseDialog()

  const dialogRef = useRef<HTMLDialogElement>(null)

  useScrollToTop(dialogRef, dialogOpen, current)

  const { case: project, employment } = findCase(current)
  const look = casePresentation[current]
  const next = nextCase(caseList, current)

  return (
    <Dialog
      id="case"
      ref={dialogRef}
      aria-labelledby="caseTitle"
      open={dialogOpen}
      closeOnClick="self"
      returnFocusTo={opener}
      onClose={dialogClosed}
    >
      <div>
        <div className="sticky top-0 z-2 flex items-center justify-between py-[9px] px-4 bg-pad border-b-2 border-b-border font-mono font-semibold text-[.92rem]/[normal]">
          <span id="fileName">{look.demo}.demo</span>
          <IconButton aria-label="Close project" id="dismiss" variant="plain" size="sm" onClick={() => dialogRef.current?.close()}>
            <Icon name="close" />
          </IconButton>
        </div>
        <DemoStage slug={current} look={look} playing={dialogOpen} />
        <div className="pt-[1.4rem] px-[1.8rem] pb-8 max-mobile:p-[1.1rem]">
          <p className="mt-0 mx-0 mb-[.3rem] max-w-[740px] font-mono font-semibold text-[.85rem]/[1.7] text-secondary max-tablet:text-[.8rem]" id="company">
            {employment.company}
          </p>
          <h3 className="mt-2 mx-0 mb-[.8rem] font-mono font-bold text-[1.8rem]/[1.22] tracking-[-.055em] text-ink" id="caseTitle">
            {project.title}
          </h3>
          <strong id="impact">{project.impact}</strong>
          <p className="mt-4 mx-0 mb-[.3rem] max-w-[740px] leading-[1.7] text-secondary" id="contribution">
            {project.story}
          </p>
          <Button id="next" className="mt-[1.4rem]" onClick={() => openProject(next.slug)}>
            Next project
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
