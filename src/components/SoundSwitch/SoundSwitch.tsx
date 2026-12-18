'use client'

import { useSoundOn } from '@/hooks/useSoundOn'
import { Icon } from '@/ui/Icon'
import { IconButton, type IconButtonSize } from '@/ui/IconButton'

type SoundSwitchProps = {
  className?: string
  size?: IconButtonSize
}

export const SoundSwitch = ({ className, size }: SoundSwitchProps) => {
  const [isOn, setSoundOn] = useSoundOn()

  return (
    <IconButton
      aria-label="Sound"
      aria-pressed={isOn}
      size={size}
      iconSize="md"
      className={className}
      onClick={() => setSoundOn(!isOn)}
    >
      <Icon name={isOn ? 'soundOn' : 'soundOff'} />
    </IconButton>
  )
}
