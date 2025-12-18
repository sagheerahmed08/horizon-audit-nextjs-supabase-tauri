"use client"

import { useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { supabase } from "@/lib/supabase"

const INACTIVITY_TIMEOUT = 15 * 60 * 1000 // 15 minutes in milliseconds
const LAST_SEEN_UPDATE_INTERVAL = 30 * 1000 // Update last_seen every 30 seconds

export function useAutoLogout(enabled: boolean = true) {
  const { signOut, user } = useAuth()
  const router = useRouter()
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastActivityRef = useRef<number>(Date.now())
  const throttleTimerRef = useRef<NodeJS.Timeout | null>(null)

  const updateLastSeen = useCallback(async () => {
    if (!user?.id) return

    try {
      await supabase
        .from("users")
        .update({
          last_seen: new Date().toISOString(),
        })
        .eq("id", user.id)
    } catch (error) {
      console.error("Failed to update last_seen:", error)
    }
  }, [user?.id])

  const resetTimer = useCallback(() => {
    if (!enabled || !user) return

    lastActivityRef.current = Date.now()
    
    // Update last_seen on activity
    updateLastSeen()

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Set new timeout
    timeoutRef.current = setTimeout(async () => {
      const timeSinceLastActivity = Date.now() - lastActivityRef.current
      
      // Double-check that we're still inactive
      if (timeSinceLastActivity >= INACTIVITY_TIMEOUT) {
        // Update last_seen and set is_logged_in to false before logout
        if (user?.id) {
          await supabase
            .from("users")
            .update({
              is_logged_in: false,
              last_seen: new Date().toISOString(),
            })
            .eq("id", user.id)
        }
        await signOut()
        router.push("/login")
      }
    }, INACTIVITY_TIMEOUT)
  }, [enabled, user, signOut, router, updateLastSeen])

  useEffect(() => {
    if (!enabled || !user) {
      // Clear timeout if disabled or user is not logged in
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
      return
    }

    // Track various user activities
    // Using throttled mousemove to avoid excessive timer resets
    const throttleDelay = 1000 // Throttle mousemove to once per second

    const handleMouseMove = () => {
      if (!throttleTimerRef.current) {
        resetTimer()
        throttleTimerRef.current = setTimeout(() => {
          throttleTimerRef.current = null
        }, throttleDelay)
      }
    }

    const events = [
      { event: "mousedown", handler: resetTimer },
      { event: "mousemove", handler: handleMouseMove },
      { event: "keydown", handler: resetTimer },
      { event: "scroll", handler: resetTimer },
      { event: "touchstart", handler: resetTimer },
      { event: "click", handler: resetTimer },
    ]

    // Initialize timer
    resetTimer()

    // Set up periodic last_seen updates
    const lastSeenInterval = setInterval(() => {
      if (user?.id && document.visibilityState === "visible") {
        updateLastSeen()
      }
    }, LAST_SEEN_UPDATE_INTERVAL)

    // Add event listeners
    events.forEach(({ event, handler }) => {
      document.addEventListener(event, handler, true)
    })

    // Also check periodically in case of tab visibility changes
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        // Tab became visible, reset timer
        resetTimer()
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)

    // Cleanup
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
        timeoutRef.current = null
      }
      if (throttleTimerRef.current) {
        clearTimeout(throttleTimerRef.current)
        throttleTimerRef.current = null
      }
      clearInterval(lastSeenInterval)
      events.forEach(({ event, handler }) => {
        document.removeEventListener(event, handler, true)
      })
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [enabled, user, resetTimer, updateLastSeen])
}

