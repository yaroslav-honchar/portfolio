import type { TimelineRole } from '@/content'

import { formatPeriod } from '@/content'
import { cn } from '@/utils/classNames'

import { CaseLinks } from './CaseLinks'

type RoleProps = { role: TimelineRole }

const badge = 'font-mono font-bold text-[.72rem]/none tracking-normal border-2 border-border rounded-[999px] py-1 px-[.55rem]'

export const Role = ({ role }: RoleProps) => {
  return (
    <li
      className={cn(
        'relative pb-[1.6rem] pl-[2.3rem] last:pb-0 max-mobile:pl-[1.8rem]',
        'before:absolute before:left-[7px] before:top-[1.4rem] before:-bottom-[.2rem] before:w-0.5 before:bg-line last:before:hidden',
        'after:absolute after:left-0 after:top-[.28rem] after:size-4 after:border-2 after:border-ink after:shadow-[2px_2px_0_var(--ink)]',
        role.current ? 'after:bg-accent' : 'after:bg-bg',
      )}
    >
      <h4 className="flex flex-wrap items-center gap-[.6rem] m-0 font-mono font-bold text-[1.12rem]/[1.3] tracking-[-.04em]">
        {role.title}
        {role.current && <span className={cn(badge, 'bg-accent text-on-accent')}>current</span>}
        {role.promoted && <span className={cn(badge, 'bg-pad')}>promoted</span>}
      </h4>
      <p className="mt-[.35rem] mb-[.9rem] font-mono font-medium text-[.85rem]/[normal] text-secondary">
        {formatPeriod(role.period)}
        {role.team && ` · ${role.team}`}
      </p>
      <ul className="grid gap-[.55rem] max-w-[760px] m-0 p-0 list-none">
        {role.results.map((result) => (
          <li key={result} className="relative pl-5 leading-[1.65] text-secondary before:absolute before:left-0 before:top-[.62em] before:size-1.5 before:bg-accent">
            {result}
          </li>
        ))}
      </ul>
      {role.cases.length > 0 && <CaseLinks cases={role.cases} />}
    </li>
  )
}
