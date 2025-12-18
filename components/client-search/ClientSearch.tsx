"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { useRouter } from "next/navigation"
import { Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useClients } from "@/hooks/useClients"
import { useAuth } from "@/lib/auth-context"
import { useDebounce } from "@/hooks/useDebounce"
import type { ClientRecord } from "@/lib/clients/types"

export function ClientSearch() {
  const router = useRouter()
  const { user } = useAuth()
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearch = useDebounce(searchQuery, 250)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const role = user?.role ?? "staff"
  const currentUsername = user?.username ?? ""

  const { clients, loading } = useClients({
    userId: user?.id,
    username: currentUsername,
    role,
  })

  const filteredClients = useMemo(() => {
    if (!debouncedSearch.trim()) {
      return []
    }
    const query = debouncedSearch.toLowerCase()
    return clients
      .filter((client) => client.name.toLowerCase().includes(query))
      .slice(0, 10)
  }, [clients, debouncedSearch])

  const handleSelectClient = (client: ClientRecord) => {
    setSearchQuery("")
    setIsFocused(false)
    setIsHovered(false)
    setIsExpanded(false)
    // Navigate to client view page
    router.push(`/clients?id=${client.id}`)
  }

  const showSearchBar = isHovered || isFocused || searchQuery.length > 0 || isExpanded
  const showResults = isFocused && filteredClients.length > 0

  // Handle expansion animation
  useEffect(() => {
    if (isHovered || isFocused || searchQuery.length > 0) {
      setIsExpanded(true)
    } else {
      // Delay collapse to allow for smooth animation
      const timer = setTimeout(() => {
        if (!isFocused && !searchQuery) {
          setIsExpanded(false)
        }
      }, 200)
      return () => clearTimeout(timer)
    }
  }, [isHovered, isFocused, searchQuery])

  // Close search when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        if (!searchQuery) {
          setIsFocused(false)
          setIsHovered(false)
          setIsExpanded(false)
        }
      }
    }

    if (showSearchBar) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [showSearchBar, searchQuery])

  // Focus input when search bar becomes visible
  useEffect(() => {
    if (isFocused && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isFocused])

  // Keyboard shortcut: Ctrl+Z (or Cmd+Z on Mac) to open search
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check for Ctrl+Z (Windows/Linux) or Cmd+Z (Mac)
      const isCtrlZ = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z"
      
      if (isCtrlZ) {
        // Don't trigger if user is typing in an input/textarea/contenteditable
        const target = event.target as HTMLElement
        const isInputFocused = 
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          target.closest('[contenteditable="true"]')

        // Only trigger if not typing in a form field
        if (!isInputFocused) {
          event.preventDefault()
          event.stopPropagation()
          
          // Open and focus the search
          setIsFocused(true)
          setIsExpanded(true)
          setIsHovered(true)
          
          // Focus the input after a small delay to ensure it's rendered
          setTimeout(() => {
            if (inputRef.current) {
              inputRef.current.focus()
              inputRef.current.select()
            }
          }, 100)
        }
      }
    }

    // Add event listener to document
    document.addEventListener("keydown", handleKeyDown, true)
    
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true)
    }
  }, [])

  const handleClear = () => {
    setSearchQuery("")
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  const handleIconClick = () => {
    setIsFocused(true)
    setIsExpanded(true)
    // Small delay to ensure animation starts
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus()
      }
    }, 100)
  }

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-end shrink-0 min-w-[40px]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        if (!isFocused && !searchQuery) {
          setIsHovered(false)
        }
      }}
    >
      {/* Search Icon Button - Fixed position, always visible when collapsed */}
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          "h-9 md:h-10 w-9 md:w-10 text-muted-foreground hover:text-foreground hover:bg-muted/50",
          "transition-opacity duration-300 ease-in-out relative z-20 shrink-0",
          showSearchBar && "opacity-0 pointer-events-none"
        )}
        onClick={handleIconClick}
        onMouseEnter={() => !showSearchBar && setIsHovered(true)}
        aria-label="Search clients"
      >
        <Search className="h-4 w-4 md:h-5 md:w-5 transition-transform duration-300" />
      </Button>

      {/* Search Input Bar - Absolutely positioned, slides in from right to left */}
      <div
        className={cn(
          "absolute right-0 top-0 flex items-center overflow-hidden origin-right",
          "transition-[width,opacity,transform,filter] duration-300 ease-in-out",
          showSearchBar
            ? "opacity-100 translate-x-0 blur-0 w-64 md:w-80 z-10"
            : "opacity-0 translate-x-8 blur-md pointer-events-none w-0 z-0"
        )}
      >
          <div className="relative w-full flex items-center">
            <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none z-10 transition-opacity duration-300" />
            <Input
              ref={inputRef}
              type="text"
              placeholder="Search clients by name | Ctrl + z"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                // Delay to allow click on results
                setTimeout(() => {
                  if (!searchQuery) {
                    setIsFocused(false)
                  }
                }, 200)
              }}
              className={cn(
                "h-9 md:h-10 w-full pl-9 pr-9 text-sm border-border bg-background text-foreground",
                "hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-primary/20",
                "transition-all duration-300 ease-in-out"
              )}
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 h-7 w-7 text-muted-foreground hover:text-foreground z-10 transition-opacity duration-200"
                onClick={handleClear}
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

      {/* Search Results Dropdown - Positioned outside the input container */}
      {showResults && (
        <div
          className={cn(
            "absolute top-full right-0 mt-1 w-64 md:w-80 max-h-[400px] overflow-y-auto rounded-md border border-border bg-card/95 backdrop-blur-sm shadow-lg z-50",
            "animate-in slide-in-from-top-2 fade-in-0 duration-200"
          )}
        >
          <div className="p-1">
            {loading ? (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                Loading clients...
              </div>
            ) : filteredClients.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                No clients found.
              </div>
            ) : (
              filteredClients.map((client) => (
                <button
                  key={client.id}
                  onClick={() => handleSelectClient(client)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-sm hover:bg-muted/50 transition-colors cursor-pointer text-left"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15">
                    <span className="text-xs font-semibold text-primary">
                      {client.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-sm font-medium text-foreground truncate">
                      {client.name}
                    </span>
                    {client.email && (
                      <span className="text-xs text-muted-foreground truncate">
                        {client.email}
                      </span>
                    )}
                  </div>
                  {client.status === "active" ? (
                    <div className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                  ) : (
                    <div className="h-2 w-2 rounded-full bg-gray-400 shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

