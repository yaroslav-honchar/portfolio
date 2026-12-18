import { useEffect, useState } from 'react'

import { navSections } from '@/config/sections'

import { activeSectionIndex } from '../utils/activeSectionIndex'

const PAGE_END_SLACK = 4

export const useActiveSection = () => {
  const [active, setActive] = useState(-1)

  useEffect(() => {
    const sections = navSections.map((item) => document.getElementById(item.id))

    const update = () => {
      const tops = sections.map((section) => section?.getBoundingClientRect().top ?? null)
      const isAtPageEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - PAGE_END_SLACK

      setActive(activeSectionIndex(tops, innerHeight, isAtPageEnd))
    }

    update()
    addEventListener('scroll', update, { passive: true })

    return () => removeEventListener('scroll', update)
  }, [])

  return active
}
