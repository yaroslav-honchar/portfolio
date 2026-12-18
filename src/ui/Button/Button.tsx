import type { ComponentProps } from 'react'

import { buttonClassName, type ButtonLook } from './buttonClass'

type ButtonProps = ComponentProps<'button'> & ButtonLook

export const Button = ({ variant, size, className, type = 'button', ...props }: ButtonProps) => {
  return <button {...props} type={type} className={buttonClassName(variant === 'link' ? { variant } : { variant, size }, className)} />
}
