export type ThemePreference = "light" | "dark" | "system"

const THEME_STORAGE_PREFIX = "theme-preference-"

const isThemePreference = (value: string | null): value is ThemePreference => {
  return value === "light" || value === "dark" || value === "system"
}

const getThemeStorageKey = (username: string) => `${THEME_STORAGE_PREFIX}${username}`

export const getStoredThemeForUser = (username: string): ThemePreference | null => {
  if (typeof window === "undefined" || !username) {
    return null
  }
  const stored = window.localStorage.getItem(getThemeStorageKey(username))
  return isThemePreference(stored) ? stored : null
}

export const setStoredThemeForUser = (username: string, theme: ThemePreference) => {
  if (typeof window === "undefined" || !username) {
    return
  }
  window.localStorage.setItem(getThemeStorageKey(username), theme)
}

export const clearStoredThemeForUser = (username: string) => {
  if (typeof window === "undefined" || !username) {
    return
  }
  window.localStorage.removeItem(getThemeStorageKey(username))
}

