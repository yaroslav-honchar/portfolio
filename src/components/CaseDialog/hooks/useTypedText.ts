import { useEffect, useState } from 'react'

const DEMO_TYPING_START_MS = 180
const DEMO_TYPING_STEP_MS = 48

export const useTypedText = (text: string, reduce: boolean) => {
  const [typed, setTyped] = useState(reduce ? text.length : 0)

  useEffect(() => {
    if (reduce) return

    const timers: ReturnType<typeof setTimeout>[] = []

    for (let i = 1; i <= text.length; i++) timers.push(setTimeout(() => setTyped(i), DEMO_TYPING_START_MS + i * DEMO_TYPING_STEP_MS))
    return () => timers.forEach(clearTimeout)
  }, [text, reduce])

  return text.slice(0, reduce ? text.length : typed)
}
