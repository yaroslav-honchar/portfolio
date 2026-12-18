'use client'

import type { CaseEntry } from '@/content'

import { useCaseDialog } from '@/components/CaseDialog'
import { Button } from '@/ui/Button'

type CaseLinksProps = { cases: CaseEntry[] }

export const CaseLinks = ({ cases }: CaseLinksProps) => {
  const { openProject } = useCaseDialog()

  return (
    <p className="flex flex-wrap items-baseline gap-[.45rem_1.1rem] mt-4 mb-0 font-mono font-semibold text-[.85rem]/[normal]">
      <span className="font-medium text-secondary">{cases.length > 1 ? 'Cases' : 'Case'}</span>
      {cases.map((c) => (
        <Button key={c.slug} variant="link" className="decoration-accent hover:text-accent" onClick={(e) => openProject(c.slug, e.currentTarget)}>
          {c.title}
        </Button>
      ))}
    </p>
  )
}
