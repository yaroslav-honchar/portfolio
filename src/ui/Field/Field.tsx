import { useId, type AriaAttributes, type ReactNode } from 'react'

import { cn } from '@/utils/classNames'

export type FieldControlProps = {
  id: string
  className: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
  'aria-describedby'?: string
}

type FieldProps = {
  label: string
  error?: string
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: AriaAttributes['aria-invalid']
  className?: string
  children: (control: FieldControlProps) => ReactNode
}

const controlClassName =
  'block w-full px-[.8rem] py-[.65rem] font-sans text-field font-normal text-inherit bg-transparent border-2 border-border rounded-control shadow-pixel placeholder:text-current placeholder:opacity-70 aria-invalid:shadow-accent'

export const Field = ({ label, error, id, 'aria-describedby': describedBy, 'aria-invalid': invalid, className, children }: FieldProps) => {
  const generatedId = useId()

  const controlId = id ?? generatedId
  const errorId = `${controlId}-error`
  const describedByIds = [describedBy, error && errorId].filter(Boolean).join(' ')

  return (
    <div className={cn('grid min-w-0 content-start gap-[.45rem]', className)}>
      <label htmlFor={controlId} className="font-mono text-label font-semibold">{label}</label>
      <div className="focus-frame [--b:0px] [--s:4px]">
        {children({
          id: controlId,
          className: controlClassName,
          'aria-invalid': error ? true : invalid,
          'aria-describedby': describedByIds || undefined,
        })}
      </div>
      {error && <p id={errorId} className="mt-[.15rem] mb-0 font-mono text-hint before:font-bold before:content-['!_']">{error}</p>}
    </div>
  )
}
