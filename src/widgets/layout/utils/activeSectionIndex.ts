export const ACTIVE_SECTION_LINE = 0.32

export const activeSectionIndex = (tops: (number | null)[], windowHeight: number, isAtPageEnd: boolean) =>
  isAtPageEnd ? tops.length - 1 : tops.findLastIndex((top) => top !== null && top < windowHeight * ACTIVE_SECTION_LINE)
