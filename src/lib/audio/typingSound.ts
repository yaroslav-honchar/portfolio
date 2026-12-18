import { createShortSound, type ShortSound } from './shortSound'
import { fetchRecording } from './webAudio'

const typingRecordingUrl = '/sounds/typing.m4a'

// The keys run from the click: a recording that arrives late joins them where they are.
export const createTypingSound = (download = () => fetchRecording(typingRecordingUrl), now?: () => number): ShortSound =>
  createShortSound(download, { now, catchesUp: true })
