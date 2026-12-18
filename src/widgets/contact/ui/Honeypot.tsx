import { CONTACT_HONEYPOT_FIELD } from '@/contracts/contact.constants'

const trapClass = 'absolute left-[-10000px] h-px w-px overflow-hidden'
const labelClass = 'font-mono text-label font-semibold'
const inputClass =
  'min-h-12 w-full px-[.8rem] py-[.65rem] font-sans text-field font-normal text-inherit bg-transparent border-2 border-border rounded-control shadow-pixel'

export const Honeypot = () => {
  return (
    <div className={trapClass} aria-hidden="true">
      <label htmlFor="contact-trap" className={labelClass}>Website</label>
      <input id="contact-trap" name={CONTACT_HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" className={inputClass} />
    </div>
  )
}
