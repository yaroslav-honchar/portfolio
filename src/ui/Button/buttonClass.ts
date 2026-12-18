import { cn } from '@/utils/classNames'

export type ButtonVariant = 'primary' | 'secondary' | 'link'

export type ButtonSize = 'md' | 'sm'

export type ButtonLook = { variant?: Exclude<ButtonVariant, 'link'>; size?: ButtonSize } | { variant: 'link'; size?: never }

const base =
  'flex items-center justify-center py-0 whitespace-nowrap font-mono font-bold no-underline cursor-pointer touch-manipulation border-2 border-border rounded-control pixel-lift focus-frame disabled:cursor-default disabled:opacity-60 disabled:translate-none aria-disabled:cursor-default aria-disabled:opacity-60 aria-disabled:translate-none'

const variants: Record<Exclude<ButtonVariant, 'link'>, string> = {
  primary: 'bg-accent text-on-accent max-tablet:px-4 max-tablet:text-[.92rem] max-tiny:text-[.86rem]',
  secondary: 'bg-pad text-inherit',
}

const sizes: Record<ButtonSize, string> = {
  md: '[--s:4px] h-12 gap-[.68rem] px-[1.28rem] text-control shadow-pixel disabled:shadow-pixel disabled:[--s:4px] aria-disabled:shadow-pixel aria-disabled:[--s:4px]',
  sm: '[--s:3px] h-10 gap-[.68rem] px-[.98rem] text-control-sm shadow-pixel-sm disabled:shadow-pixel-sm disabled:[--s:3px] aria-disabled:shadow-pixel-sm aria-disabled:[--s:3px] max-mobile:h-9 max-mobile:gap-[.45rem] max-mobile:px-[.68rem] max-mobile:text-[.82rem] max-mobile:[&_svg]:w-4 max-phone:px-2 max-phone:text-[.79rem]',
}

const link =
  'inline p-0 border-0 bg-transparent text-inherit cursor-pointer touch-manipulation underline decoration-transparent decoration-2 underline-offset-4 hover:decoration-accent focus-visible:decoration-accent disabled:cursor-default disabled:opacity-60 aria-disabled:cursor-default aria-disabled:opacity-60'

export const buttonClassName = (look: ButtonLook, className?: string) =>
  look.variant === 'link'
    ? cn(link, className)
    : cn(base, variants[look.variant ?? 'secondary'], sizes[look.size ?? 'md'], className)
