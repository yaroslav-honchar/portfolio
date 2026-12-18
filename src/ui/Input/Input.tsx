import type { ComponentProps } from 'react'

import { Field } from '@/ui/Field'
import { cn } from '@/utils/classNames'

type InputProps = ComponentProps<'input'> & {
  label: string
  error?: string
}

export const Input = ({ label, error, id, className, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...props }: InputProps) => {
  return (
    <Field label={label} error={error} id={id} aria-describedby={describedBy} aria-invalid={invalid} className={className}>
      {(control) => <input {...props} {...control} className={cn(control.className, 'min-h-12')} />}
    </Field>
  )
}
