import { useEffect, type RefObject } from 'react'

export const useScrollToTop = (ref: RefObject<HTMLElement | null>, shown: boolean, page: unknown) => {
  useEffect(() => {
    if (shown && ref.current) ref.current.scrollTop = 0
  }, [ref, shown, page])
}
