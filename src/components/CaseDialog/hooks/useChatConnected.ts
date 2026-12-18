import { useEffect, useState } from 'react'

const DEMO_CHAT_CONNECT_MS = 1100

export const useChatConnected = (reduce: boolean) => {
  const [connected, setConnected] = useState(reduce)

  useEffect(() => {
    if (reduce) return

    const timer = setTimeout(() => setConnected(true), DEMO_CHAT_CONNECT_MS)

    return () => clearTimeout(timer)
  }, [reduce])

  return connected || reduce
}
