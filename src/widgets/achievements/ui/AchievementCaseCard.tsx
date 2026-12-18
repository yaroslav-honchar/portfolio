'use client'

import type { CaseEntry } from '@/content'

import { caseFocusProps, useCaseDialog } from '@/components/CaseDialog'

import { AchievementCard } from './AchievementCard'

type AchievementCaseCardProps = { metric: string; label: string; entry: CaseEntry }

export const AchievementCaseCard = ({ metric, label, entry }: AchievementCaseCardProps) => {
  const { openProject } = useCaseDialog()

  return (
    <AchievementCard
      metric={metric}
      label={label}
      footnote={`Case: ${entry.title}`}
      onClick={(e) => openProject(entry.slug, e.currentTarget)}
      {...caseFocusProps(entry.slug)}
    />
  )
}
