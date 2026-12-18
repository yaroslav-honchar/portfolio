import type { CSSProperties } from 'react'

import type { CssRect } from '../model/window/monitor'

export const place = ({ left, top, width, height }: CssRect): CSSProperties => ({ left, top, width, height })
