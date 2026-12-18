import { createShortSound, type ShortSound } from './shortSound'
import { fetchRecording } from './webAudio'

const switchRecordingUrl = '/sounds/click-light-switch.m4a'

export const createSwitchSound = (): ShortSound => createShortSound(() => fetchRecording(switchRecordingUrl))
