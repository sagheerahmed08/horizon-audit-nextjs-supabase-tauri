"use client"

import { useEffect } from "react"

/**
 * Suppresses known CSS color parsing errors that are harmless.
 * These errors occur when libraries like html2canvas try to parse
 * modern CSS color functions (oklch, lab) that aren't fully supported.
 */
export function SuppressCssErrors() {
  useEffect(() => {
    // Suppress console errors related to color function parsing
    const originalError = console.error
    const originalWarn = console.warn

    console.error = (...args: any[]) => {
      const message = args.join(' ')
      // Ignore color function parsing errors
      if (
        typeof message === 'string' &&
        (message.includes('lab') ||
          message.includes('oklch') ||
          message.includes('unsupported color') ||
          message.includes('Attempting to parse an unsupported color'))
      ) {
        return
      }
      originalError.apply(console, args)
    }

    console.warn = (...args: any[]) => {
      const message = args.join(' ')
      // Ignore color function parsing warnings
      if (
        typeof message === 'string' &&
        (message.includes('lab') ||
          message.includes('oklch') ||
          message.includes('unsupported color') ||
          message.includes('Attempting to parse an unsupported color'))
      ) {
        return
      }
      originalWarn.apply(console, args)
    }

    // Cleanup: restore original console methods
    return () => {
      console.error = originalError
      console.warn = originalWarn
    }
  }, [])

  return null
}





