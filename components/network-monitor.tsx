"use client"

import { useEffect, useRef } from "react"
import { useToast } from "@/hooks/use-toast"

// Utility function to check if an error is a network error
export function isNetworkError(error: any): boolean {
  if (!error) return false
  
  const errorMessage = typeof error === "string" 
    ? error 
    : error?.message || error?.toString() || ""
  
  const errorMessageLower = errorMessage.toLowerCase()
  
  return (
    errorMessageLower.includes("failed to fetch") ||
    errorMessageLower.includes("networkerror") ||
    errorMessageLower.includes("network error") ||
    errorMessageLower.includes("network request failed") ||
    errorMessageLower.includes("fetch failed") ||
    errorMessageLower.includes("connection") ||
    errorMessageLower.includes("timeout") ||
    errorMessageLower.includes("err_network") ||
    errorMessageLower.includes("err_internet_disconnected") ||
    (error instanceof TypeError && errorMessageLower.includes("fetch"))
  )
}

export function NetworkMonitor() {
  const { toast } = useToast()
  const hasShownOfflineToast = useRef(false)
  const lastNetworkErrorTime = useRef(0)
  const isFetchIntercepted = useRef(false)

  useEffect(() => {
    if (typeof window === "undefined") return

    // Small delay to ensure toast system is ready
    const initTimeout = setTimeout(() => {
      // Check initial network status
      if (!navigator.onLine) {
        toast({
          title: "No Internet Connection",
          description: "Check your internet connection",
          variant: "destructive",
        })
        hasShownOfflineToast.current = true
      }
    }, 100)

    const handleOnline = () => {
      if (hasShownOfflineToast.current) {
        toast({
          title: "Connection Restored",
          description: "You're back online",
        })
        hasShownOfflineToast.current = false
      }
    }

    const handleOffline = () => {
      toast({
        title: "No Internet Connection",
        description: "Check your internet connection",
        variant: "destructive",
      })
      hasShownOfflineToast.current = true
    }

    // Intercept fetch errors to detect network failures (only once)
    if (!isFetchIntercepted.current) {
      const originalFetch = window.fetch
      isFetchIntercepted.current = true
      
      window.fetch = async (...args) => {
        try {
          const response = await originalFetch(...args)
          // If we get a response, we're online
          if (hasShownOfflineToast.current && navigator.onLine) {
            hasShownOfflineToast.current = false
          }
          return response
        } catch (error: any) {
          // Check if it's a network error
          if (isNetworkError(error)) {
            const now = Date.now()
            // Throttle toast notifications (don't show more than once per 5 seconds)
            if (now - lastNetworkErrorTime.current > 5000) {
              toast({
                title: "No Internet Connection",
                description: "Check your internet connection",
                variant: "destructive",
              })
              hasShownOfflineToast.current = true
              lastNetworkErrorTime.current = now
            }
          }
          throw error
        }
      }
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      clearTimeout(initTimeout)
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [toast])

  return null
}

