export type StorageArea = 'local' | 'session'

// Call only inside a `try`: with storage blocked the lookup itself throws.
const webStorage = (area: StorageArea) => (area === 'local' ? localStorage : sessionStorage)

export const readStored = <T>(area: StorageArea, key: string, parse: (text: string) => T | undefined, fallback: T): T => {
  try {
    const text = webStorage(area).getItem(key)

    return (text === null ? undefined : parse(text)) ?? fallback
  } catch {
    return fallback
  }
}

export const writeStored = (area: StorageArea, key: string, text: string) => {
  try {
    webStorage(area).setItem(key, text)
  } catch {
    // Blocked or full: the caller keeps the value in memory.
  }
}

export const removeStored = (area: StorageArea, key: string) => {
  try {
    webStorage(area).removeItem(key)
  } catch {
    // Blocked: nothing was stored.
  }
}
