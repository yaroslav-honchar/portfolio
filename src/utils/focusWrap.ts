// A modal `<dialog>` lets Tab past its last control reach the browser's own controls.
// `current` is -1 when no control has focus; null leaves the move to the browser.
export const wrapFocus = (count: number, current: number, isBackward: boolean): number | null => {
  if (count === 0) return null
  const last = count - 1

  if (current < 0 || current > last) return isBackward ? last : 0
  if (isBackward) return current === 0 ? last : null
  return current === last ? 0 : null
}
