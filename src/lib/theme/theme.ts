export type Theme = 'light' | 'dark'

export const themes: Theme[] = ['light', 'dark']

export const defaultTheme: Theme = 'light'

export const themeStorageKey = 'yh-theme'

// The `--bg` of each theme in globals.css.
export const themeColor = { light: '#fff9ed', dark: '#1e1e2d' } as const satisfies Record<Theme, string>

// Stale in an effect that runs on a theme switch: `next-themes` sets the class later.
// Use the `theme` of `useSiteTheme` there.
export const currentTheme = (): Theme => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')
