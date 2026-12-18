import { createShortSound, type ShortSound } from './shortSound'
import { fetchRecording } from './webAudio'

const plantRecordingUrl = '/sounds/harp-boing.m4a'

export type PlantSound = ShortSound

export const createPlantSound = (download = () => fetchRecording(plantRecordingUrl), now?: () => number): PlantSound => createShortSound(download, { now })
