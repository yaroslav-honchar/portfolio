import type { ComponentProps } from 'react'

import { Field } from '@/ui/Field'
import { cn } from '@/utils/classNames'

type TextareaProps = ComponentProps<'textarea'> & {
  label: string
  error?: string
}

export const Textarea = ({ label, error, id, className, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...props }: TextareaProps) => {
  return (
    <Field label={label} error={error} id={id} aria-describedby={describedBy} aria-invalid={invalid} className={className}>
      {(control) => <textarea {...props} {...control} className={cn(control.className, 'min-h-[9.5rem] resize-y')} />}
    </Field>
  )
}
