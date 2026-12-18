import { useState } from 'react'

export const useReplay = () => {
  const [run, setRun] = useState(0)

  const replay = () => setRun((r) => r + 1)

  return { run, replay }
}
