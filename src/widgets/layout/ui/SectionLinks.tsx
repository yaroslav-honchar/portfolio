import { PixelText } from '@/components/PixelText'
import { navSections, sectionHref } from '@/config/sections'

const link =
  'relative leading-[2] after:absolute after:inset-x-0 after:bottom-0 after:h-0.75 after:bg-accent after:origin-left after:scale-x-0 after:transition-transform after:duration-200 after:ease-[ease] hover:after:scale-x-100 aria-[current=location]:after:scale-x-100'

type SectionLinksProps = { active: number; pixel?: boolean }

export const SectionLinks = ({ active, pixel }: SectionLinksProps) => {
  return navSections.map((item, i) => (
    <a key={item.id} href={sectionHref(item.id)} className={link} aria-current={i === active ? 'location' : undefined}>
      {pixel ? <PixelText text={item.label} /> : item.label}
    </a>
  ))
}
