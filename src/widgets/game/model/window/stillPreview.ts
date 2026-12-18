export type StillPreviewState = {
  // Decided at opening: a preference changed mid-Run must not freeze the Run.
  readonly opensStill: boolean | null
  readonly hasChosenToPlay: boolean
}

export const initialStillPreview: StillPreviewState = { opensStill: null, hasChosenToPlay: false }

export const syncStillPreview = (state: StillPreviewState, isOpen: boolean, prefersReducedMotion: boolean): StillPreviewState => {
  if (isOpen && state.opensStill === null) return { ...state, opensStill: prefersReducedMotion }
  if (!isOpen && state.opensStill !== null) return { ...state, opensStill: null }
  return state
}

export const choosePlay = (state: StillPreviewState): StillPreviewState => ({ ...state, hasChosenToPlay: true })

export const isStillPreview = (state: StillPreviewState) => state.opensStill === true && !state.hasChosenToPlay
