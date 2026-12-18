type WebKitNavigator = Navigator & { audioSession?: { type: string } }

// Call inside a press: iOS starts audio only from a user gesture.
export const createAudioContext = () => {
  const { audioSession } = navigator as WebKitNavigator

  // WebKit: as media, the iPhone's silent switch no longer mutes the page.
  if (audioSession) audioSession.type = 'playback'
  return new AudioContext()
}

export const fetchRecording = (url: string) =>
  fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${url}: ${response.status}`)
    return response.arrayBuffer()
  })

export const createRecording = (context: BaseAudioContext, download: () => Promise<ArrayBuffer>) => {
  let buffer: AudioBuffer | null = null
  let decoding: Promise<AudioBuffer> | null = null

  return {
    buffer: () => buffer,
    load: () =>
      (decoding ??= download()
        .then((bytes) => context.decodeAudioData(bytes))
        .then(
          (decoded) => (buffer = decoded),
          (error: unknown) => {
            decoding = null
            throw error
          },
        )),
  }
}
