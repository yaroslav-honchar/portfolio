import type { RunResult } from './savedProgress'

import { technologies, type Technology } from './tech'

export type StackTile = {
  readonly technology: Technology
  readonly isHighlighted: boolean
  readonly label: string
}

export const stackTiles = (stack: readonly Technology[]): readonly StackTile[] => {
  return technologies.map((technology) => {
    const isHighlighted = stack.includes(technology)

    return { technology, isHighlighted, label: `${technology}, ${isHighlighted ? 'collected' : 'not collected yet'}` }
  })
}

export const stackCount = (stack: readonly Technology[]) => `${stackTiles(stack).filter((tile) => tile.isHighlighted).length} of ${technologies.length} collected`

export const stackSummary = (result: RunResult): string => {
  return `Your stack: ${stackCount(result.stack)}, best score ${result.best}`
}
