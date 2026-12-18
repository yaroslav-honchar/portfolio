import { iconSprite } from './iconSprite'

export type IconName =
  | 'cat' | 'catPleased' | 'catWaiting' | 'catSad' | 'catAsleep' | 'download' | 'email' | 'linkedin' | 'github'
  | 'rotate' | 'pin' | 'spark' | 'folder' | 'copyIcon' | 'close' | 'back' | 'soundOn' | 'soundOff'

export const IconSprite = () => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="defs">
      <defs dangerouslySetInnerHTML={{ __html: iconSprite }} />
    </svg>
  )
}

type IconProps = { name: IconName }

export const Icon = ({ name }: IconProps) => {
  return (
    <svg aria-hidden="true" className="icon">
      <use href={`#${name}`} />
    </svg>
  )
}
