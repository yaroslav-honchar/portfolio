import type { ComponentProps } from 'react'

import { iconButtonClassName, type IconButtonLook } from './iconButtonClass'

type IconButtonLinkProps = ComponentProps<'a'> &
  IconButtonLook & {
    href: string
    'aria-label': string
  }

export const IconButtonLink = ({ variant, size, iconSize, className, ...props }: IconButtonLinkProps) => {
  return <a {...props} className={iconButtonClassName({ variant, size, iconSize }, className)} />
}
