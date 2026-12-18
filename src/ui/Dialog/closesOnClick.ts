export type DialogBox = { left: number; right: number; top: number; bottom: number }

export type DialogPoint = { x: number; y: number; onDialog: boolean }

// A click on `::backdrop` targets the dialog itself, so only the box tells them apart.
export const isOnBackdrop = (box: DialogBox, { x, y, onDialog }: DialogPoint) =>
  onDialog && (x < box.left || x > box.right || y < box.top || y > box.bottom)

export const isBackdropClick = (press: DialogPress, release: DialogPress) =>
  isOnBackdrop(press.box, press.point) && isOnBackdrop(release.box, release.point)

export type DialogPress = { box: DialogBox; point: DialogPoint }

export type DialogCloseOnClick = 'backdrop' | 'self'

export const closesOnClick = (mode: DialogCloseOnClick, press: DialogPress | null, release: DialogPress) =>
  mode === 'self' ? release.point.onDialog : press !== null && isBackdropClick(press, release)
