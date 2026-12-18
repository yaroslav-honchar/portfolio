import type { ComponentProps } from 'react'

import { buttonClassName, type ButtonLook } from './buttonClass'

type ButtonLinkProps = ComponentProps<'a'> & ButtonLook & { href: string }

export const ButtonLink = ({ variant, size, className, ...props }: ButtonLinkProps) => {
  return <a {...props} className={buttonClassName(variant === 'link' ? { variant } : { variant, size }, className)} />
}
