import { PixelText } from '@/components/PixelText'
import { ButtonLink } from '@/ui/Button'
import { Icon } from '@/ui/Icon'

export const NotFound = () => {
  return (
    <div className="wrap grid min-h-dvh content-center justify-items-center py-12 text-center">
      <h1 className="m-0 [&_.letters]:h-27 [&_.letters]:w-auto max-mobile:[&_.letters]:h-18"><PixelText text="404" /></h1>
      <div className="mt-10 [&_.icon]:h-27 [&_.icon]:w-33"><Icon name="catPleased" /></div>
      <p className="mt-8 mb-0 font-mono text-[1.25rem]/[1.4] font-bold tracking-[-.05em]">The cat knocked this page off the desk.</p>
      <p className="mt-2 mb-0 text-secondary">No regrets, by the look of it.</p>
      <ButtonLink variant="primary" href="/" className="mt-8">Back to the desk</ButtonLink>
    </div>
  )
}
