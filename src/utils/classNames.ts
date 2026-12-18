import { extendTailwindMerge } from 'tailwind-merge'

// A token of globals.css missing here counts as a colour: `text-control` would drop `text-ink`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['control', 'control-sm', 'label', 'field', 'hint'],
      shadow: ['pixel-pressed', 'pixel-xs', 'pixel-sm', 'pixel', 'pixel-lg', 'pixel-xl', 'pixel-side'],
      radius: ['control', 'dialog'],
    },
  },
})

export const cn = (...classes: (string | false | null | undefined)[]) => twMerge(classes)
