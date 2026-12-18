import { cn } from '@/utils/classNames'

export type IconButtonVariant = 'framed' | 'plain' | 'bare'
export type IconButtonSize = 'sm' | 'md' | 'lg' | 'line-sm' | 'line-md' | 'line-lg'
export type IconButtonIconSize = 'sm' | 'md'

export type IconButtonLook = {
  variant?: IconButtonVariant
  size?: IconButtonSize
  iconSize?: IconButtonIconSize
}

const base = 'grid shrink-0 place-items-center p-0 text-inherit cursor-pointer touch-manipulation'

const variants: Record<IconButtonVariant, string> = {
  framed: 'bg-pad border-2 border-border rounded-control shadow-pixel-sm focus-frame [--s:3px] hover:bg-accent hover:text-on-accent',
  plain: 'bg-transparent border-0 hover:bg-accent hover:text-on-accent',
  bare: 'bg-transparent border-0',
}

const sizes: Record<IconButtonSize, string> = {
  sm: 'size-7',
  md: 'size-10',
  lg: 'size-11',
  'line-sm': 'w-[30px] h-7',
  'line-md': 'w-8 h-[38px] text-[1.05rem]',
  'line-lg': 'w-8 h-10 text-[1.37rem]',
}

const iconSizes: Record<IconButtonIconSize, string> = { sm: '[&_svg]:size-4', md: '[&_svg]:size-4.5' }

export const iconButtonClassName = ({ variant = 'framed', size = 'md', iconSize }: IconButtonLook, className?: string) =>
  cn(base, variants[variant], sizes[size], iconSize && iconSizes[iconSize], className)
