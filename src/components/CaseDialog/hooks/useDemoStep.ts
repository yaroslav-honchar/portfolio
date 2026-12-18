import { useEffect, useState } from 'react'

const DEMO_START_MS = 180

// Counts from 0 up to `last`, one step every `stepMs`; with reduced motion it is `last` at once.
export const useDemoStep = (last: number, stepMs: number, reduce: boolean) => {
  const [step, setStep] = useState(reduce ? last : 0)

  useEffect(() => {
    if (reduce) return

    const timers = Array.from({ length: last }, (_, i) => setTimeout(() => setStep(i + 1), DEMO_START_MS + (i + 1) * stepMs))

    return () => timers.forEach(clearTimeout)
  }, [last, stepMs, reduce])

  return reduce ? last : step
}
