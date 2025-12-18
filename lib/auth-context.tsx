"use client"

import { createContext, useContext, useEffect, useState } from "react"
import { supabase } from "./supabase"
import { isTauri } from "@tauri-apps/api/core"
import {
  hashPasswordWithPBKDF2,
  verifyPassword as verifyPasswordWithFallback,
  updateUserPassword as buildPasswordUpdate,
} from "./password-utils"

export type UserRole = "founder" | "staff" | "cashier" | "intern"

interface UserProfile {
  id: number
  username: string
  full_name: string | null
  role: UserRole
}

interface AuthContextType {
  user: UserProfile | null
  loading: boolean
  signIn: (username: string, password: string) => Promise<{ error: any }>
  signUp: (username: string, password: string, fullName: string, role?: UserRole, founderPassword?: string) => Promise<{
    error: any
  }>
  signOut: () => Promise<void>
  updatePassword: (newPassword: string) => Promise<{ error: any }>
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

async function hashPasswordString(password: string) {
  const { hash, salt } = await hashPasswordWithPBKDF2(password)
  return `${hash}:${salt}`
}

const DEFAULT_ORG_SETTINGS = {
  org_name: "Kathir Associates",
  address: "22nd, Chinna Kannu Chetty Street, Karaikal, Puducherry 609602",
  email: "Kathirassociates@gmail.com",
  phone: "+91 9629400488",
  timezone: "Asia/Kolkata",
  business_types: [
    "Retail and wholesale",
    "Liquor store",
    "Petrol bunk",
    "Contractor",
    "Hotel and room",
  ],
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Load session from localStorage
    const loadSession = async () => {
      try {
        // In Tauri, clear session on app startup to force login
        if (isTauri()) {
          localStorage.removeItem("user")
          setUser(null)
          setLoading(false)
          return
        }

        const storedUser = localStorage.getItem("user")
        if (storedUser) {
          const userData = JSON.parse(storedUser)
          // Verify session is still valid by checking if user exists
          const { data, error } = await supabase
            .from("users")
            .select("id, username, full_name, role")
            .eq("id", userData.id)
            .single()

          if (error || !data) {
            localStorage.removeItem("user")
            setUser(null)
          } else {
            // Update login status and last seen when session is restored
            const now = new Date().toISOString()
            await supabase
              .from("users")
              .update({
                is_logged_in: true,
                last_seen: now,
              })
              .eq("id", data.id)

            setUser({
              id: data.id,
              username: data.username,
              full_name: data.full_name,
              role: data.role,
            })
          }
        }
      } catch (error) {
        console.error("Error loading session:", error)
        localStorage.removeItem("user")
        setUser(null)
      } finally {
        setLoading(false)
      }
    }
    loadSession()
  }, [])

  const signIn = async (username: string, password: string) => {
    try {
      // Get user from database
      const { data: userData, error: fetchError } = await supabase
        .from("users")
        .select("id, username, password_hash, full_name, role, is_active")
        .eq("username", username)
        .single()

      if (fetchError || !userData) {
        return { error: { message: "Invalid username or password" } }
      }

      if (!userData.is_active) {
        return { error: { message: "Your account is inactive. Contact the founder." } }
      }

      const isValid = await verifyPasswordWithFallback(password, userData.password_hash)
      if (!isValid) {
        return { error: { message: "Invalid username or password" } }
      }

      // Update login status and last seen in database
      const now = new Date().toISOString()
      await supabase
        .from("users")
        .update({
          is_logged_in: true,
          last_seen: now,
        })
        .eq("id", userData.id)

      // Note: Storage policies require Supabase Auth, but we use custom auth
      // The storage bucket is public, so operations should work via anon policies
      // If you need authenticated storage, you'll need to set up Supabase Auth sessions

      // Create session
      const userProfile: UserProfile = {
        id: userData.id,
        username: userData.username,
        full_name: userData.full_name,
        role: userData.role,
      }

      localStorage.setItem("user", JSON.stringify(userProfile))
      setUser(userProfile)

      return { error: null }
    } catch (error: any) {
      return { error: { message: error.message || "An error occurred during sign in" } }
    }
  }

  const signUp = async (
    username: string,
    password: string,
    fullName: string,
    role: UserRole = "staff",
    founderPassword?: string,
  ) => {
    try {
      const targetRole: UserRole = role ?? "staff"

      // Determine founder status
      const { data: founderUsers, error: founderFetchError } = await supabase
        .from("users")
        .select("id, password_hash")
        .eq("role", "founder")
        .limit(1)

      if (founderFetchError) {
        return { error: { message: founderFetchError.message || "Unable to verify founder status" } }
      }

      const existingFounder = founderUsers && founderUsers.length > 0 ? founderUsers[0] : null

      if (targetRole === "founder" && existingFounder) {
        return { error: { message: "A founder account already exists. Please log in instead." } }
      }

      if (targetRole !== "founder") {
        if (!existingFounder) {
          return { error: { message: "Create a founder account before adding additional team members." } }
        }
        if (!founderPassword) {
          return { error: { message: "Founder password is required to create non-founder accounts." } }
        }
        const founderPasswordValid = await verifyPasswordWithFallback(founderPassword, existingFounder.password_hash)
        if (!founderPasswordValid) {
          return { error: { message: "Invalid founder password. Account not created." } }
        }
      }

      // Check if username already exists
      const { data: existingUser } = await supabase
        .from("users")
        .select("id")
        .eq("username", username)
        .single()

      if (existingUser) {
        return { error: { message: "Username already exists" } }
      }

      // Hash password with salt
      const passwordHash = await hashPasswordString(password)

      // Create user
      const { data: newUser, error: insertError } = await supabase
        .from("users")
        .insert({
          username,
          password_hash: passwordHash,
          full_name: fullName,
          role: targetRole,
        })
        .select("id, username, full_name, role")
        .single()

      if (insertError || !newUser) {
        return { error: { message: insertError?.message || "Failed to create user" } }
      }

      // Create default settings for new user based on founder/shared record
      const { data: sharedSettings } = await supabase
        .from("settings")
        .select("org_name, address, email, phone, timezone, business_types, quotation_items")
        .is("user_id", null)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle()

      const inheritedSettings = {
        org_name: sharedSettings?.org_name ?? DEFAULT_ORG_SETTINGS.org_name,
        address: sharedSettings?.address ?? DEFAULT_ORG_SETTINGS.address,
        email: sharedSettings?.email ?? DEFAULT_ORG_SETTINGS.email,
        phone: sharedSettings?.phone ?? DEFAULT_ORG_SETTINGS.phone,
        timezone: sharedSettings?.timezone ?? DEFAULT_ORG_SETTINGS.timezone,
        business_types:
          Array.isArray(sharedSettings?.business_types) && sharedSettings.business_types.length > 0
            ? sharedSettings.business_types
            : DEFAULT_ORG_SETTINGS.business_types,
        quotation_items:
          Array.isArray(sharedSettings?.quotation_items) && sharedSettings.quotation_items.length > 0
            ? sharedSettings.quotation_items
            : ["GST Filing", "Income Tax Filing"],
      }

      await supabase.from("settings").insert({
        user_id: newUser.id,
        ...inheritedSettings,
      })

      // Create session
      const userProfile: UserProfile = {
        id: newUser.id,
        username: newUser.username,
        full_name: newUser.full_name,
        role: newUser.role,
      }

      localStorage.setItem("user", JSON.stringify(userProfile))
      setUser(userProfile)

      return { error: null }
    } catch (error: any) {
      return { error: { message: error.message || "An error occurred during sign up" } }
    }
  }

  const signOut = async () => {
    // Update logout status in database if user is logged in
    if (user?.id) {
      await supabase
        .from("users")
        .update({
          is_logged_in: false,
          last_seen: new Date().toISOString(),
        })
        .eq("id", user.id)
    }
    
    localStorage.removeItem("user")
    setUser(null)
  }

  const updatePassword = async (newPassword: string) => {
    if (!user) {
      return { error: { message: "Not authenticated" } }
    }

    try {
      // Hash password with salt
      const { hash, salt } = await buildPasswordUpdate(newPassword)
      const passwordHash = `${hash}:${salt}`

      const { error } = await supabase
        .from("users")
        .update({ password_hash: passwordHash })
        .eq("id", user.id)

      if (error) {
        return { error: { message: error.message || "Failed to update password" } }
      }

      return { error: null }
    } catch (error: any) {
      return { error: { message: error.message || "An error occurred" } }
    }
  }

  const value = {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    updatePassword,
    isAdmin: user?.role === "founder" || user?.role === "cashier",
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
