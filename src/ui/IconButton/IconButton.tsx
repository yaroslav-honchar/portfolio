import type { ComponentProps } from 'react'

import { iconButtonClassName, type IconButtonLook } from './iconButtonClass'

type IconButtonProps = ComponentProps<'button'> &
  IconButtonLook & {
    'aria-label': string
  }

export const IconButton = ({ variant, size, iconSize, className, type = 'button', ...props }: IconButtonProps) => {
  return <button {...props} type={type} className={iconButtonClassName({ variant, size, iconSize }, className)} />
}
