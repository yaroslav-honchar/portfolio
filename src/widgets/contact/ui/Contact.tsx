import { PixelText } from '@/components/PixelText'
import { SectionHeading } from '@/components/Section'
import { profile } from '@/content'
import { Icon } from '@/ui/Icon'

import { ContactForm } from './ContactForm'
import { CopyEmail } from './CopyEmail'

const locationClass = 'mb-[1.9rem] flex items-center gap-2 font-mono text-[1rem]/[normal] font-medium [&_.icon]:w-4 [&_.icon]:text-accent'

export const Contact = () => {
  return (
    <>
      <div className={locationClass}><Icon name="pin" />{profile.location}</div>
      <SectionHeading large><PixelText text="Get in touch" /></SectionHeading>
      <CopyEmail email={profile.email} />
      <ContactForm email={profile.email} />
    </>
  )
}
