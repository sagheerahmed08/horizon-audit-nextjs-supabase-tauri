"use client"


import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import type { UserRole } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { supabase } from "@/lib/supabase"
import { verifyPassword, hashPasswordWithPBKDF2 } from "@/lib/password-utils"
import { Waves, Palette } from "lucide-react"

const featureHighlights = [
  "Track receipts and billing efficiently",
  "Schedule work, tasks, and appointments",
  "Access tools for productivity and operations",
  "Discover more about us and our services",
  "Learn detailed work procedures for smooth operations",
]

const supportContacts = [
  {
    title: "Support Hotline",
    value: "+91 9629400488",
    icon: (
      <svg className="w-5 h-5 text-[#012faa]" fill="currentColor" viewBox="0 0 20 20">
        <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
      </svg>
    ),
  },
  {
    title: "Support Email",
    value: "teamkathirassociates@gmail.com",
    icon: (
      <svg className="w-5 h-5 text-[#012faa]" fill="currentColor" viewBox="0 0 20 20">
        <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
        <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
      </svg>
    ),
  },
]

export default function LoginPage() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [fullName, setFullName] = useState("")
  const [role, setRole] = useState<UserRole>("staff")
  const [founderPassword, setFounderPassword] = useState("")
  const [isSignUp, setIsSignUp] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [fadeIn, setFadeIn] = useState(false)
  const [showFounderPassword, setShowFounderPassword] = useState(false)
  const [founderExists, setFounderExists] = useState<boolean | null>(null)
  const [useWaveBackground, setUseWaveBackground] = useState(true)

  const { signIn, signUp, user, loading: authLoading } = useAuth()
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [changeUsername, setChangeUsername] = useState("")
  const [changeOldPassword, setChangeOldPassword] = useState("")
  const [changeNewPassword, setChangeNewPassword] = useState("")
  const [changeFounderPassword, setChangeFounderPassword] = useState("")
  const [changeLoading, setChangeLoading] = useState(false)
  const router = useRouter()

  // If user is already authenticated, redirect to home
  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    const timeout = setTimeout(() => setFadeIn(true), 50)
    return () => clearTimeout(timeout)
  }, [])

  // Load wave background preference from localStorage
  useEffect(() => {
    const savedPreference = localStorage.getItem("login-wave-background")
    if (savedPreference !== null) {
      setUseWaveBackground(savedPreference === "true")
    }
  }, [])

  // Save wave background preference to localStorage
  const toggleWaveBackground = () => {
    const newValue = !useWaveBackground
    setUseWaveBackground(newValue)
    localStorage.setItem("login-wave-background", String(newValue))
  }

  useEffect(() => {
    const checkFounderStatus = async () => {
      // Check if Supabase client is available
      if (!supabase) {
        console.error("Failed to check founder status: Supabase client is not initialized")
        setFounderExists(false)
        setRole("founder")
        return
      }

      try {
        const { data, error } = await supabase.from("users").select("id").eq("role", "founder").limit(1)
        
        if (error) {
          // Safely extract error information with multiple fallbacks
          let errorMessage = "Unknown error"
          let errorDetails: any = null
          let errorHint: string | null = null
          let errorCode: string | null = null

          // Try to extract error properties safely with proper type checking
          if (error && typeof error === 'object') {
            errorMessage = (error as any).message || (error as any).msg || String(error) || "Unknown error"
            errorDetails = (error as any).details || null
            errorHint = (error as any).hint || null
            errorCode = (error as any).code || null
            
            // If error object appears empty, try to inspect it
            if (!errorMessage || errorMessage === "[object Object]") {
              try {
                const errorKeys = Object.keys(error)
                if (errorKeys.length === 0) {
                  errorMessage = "Empty error object - likely a network/connection issue"
                } else {
                  errorMessage = `Error with keys: ${errorKeys.join(", ")}`
                }
              } catch {
                errorMessage = "Network connection error"
              }
            }
          } else if (error) {
            errorMessage = String(error)
          }

          // Check if it's a network error
          const isNetworkError = 
            errorMessage.includes("Failed to fetch") ||
            errorMessage.includes("NetworkError") ||
            errorMessage.includes("TypeError") ||
            errorMessage.toLowerCase().includes("network") ||
            errorMessage === "Unknown error" ||
            !errorCode

          // Log error information safely
          console.error(`Failed to check founder status${isNetworkError ? " - network error" : ""}:`, errorMessage)
          if (errorDetails) console.error("  Details:", errorDetails)
          if (errorHint) console.error("  Hint:", errorHint)
          if (errorCode) console.error("  Code:", errorCode)
          if (isNetworkError) {
            console.error("  Suggestion: Please check your internet connection and Supabase configuration in .env.local")
          }
          
          // On network error, assume no founder exists to allow creating one
          // This prevents blocking the user if Supabase is temporarily unavailable
          setFounderExists(false)
          setRole("founder")
          return
        }
        
        const exists = (data?.length ?? 0) > 0
        setFounderExists(exists)
        setRole(exists ? "staff" : "founder")
      } catch (err: any) {
        // Safely extract error information from catch block
        const errMessage = err?.message || String(err) || "Unknown error"
        const errStack = err?.stack || null
        
        // Handle network or other errors
        const isNetworkError = 
          errMessage.includes("Failed to fetch") ||
          errMessage.includes("NetworkError") ||
          errMessage.includes("TypeError") ||
          errMessage === "Unknown error"

        // Build error payload safely
        const errorPayload: any = {
          message: errMessage,
        }
        
        if (errStack) errorPayload.stack = errStack
        
        if (isNetworkError) {
          errorPayload.suggestion = "Please check your internet connection and Supabase configuration in .env.local"
        }

        // Log error with safe serialization
        try {
          console.error("Failed to check founder status" + (isNetworkError ? " - network error" : "") + ":", JSON.stringify(errorPayload, null, 2))
        } catch (logError) {
          // Fallback if JSON.stringify fails
          console.error("Failed to check founder status:", errMessage)
          if (errStack) console.error("Stack:", errStack)
        }
        
        // On error, assume no founder exists to allow creating one
        setFounderExists(false)
        setRole("founder")
      }
    }

    checkFounderStatus()
  }, [])

  useEffect(() => {
    if (!authLoading && user) {
      router.push("/")
    }
  }, [user, authLoading, router])
  const handlePasswordChange = async () => {
    setError(null)
    setSuccess(null)
    if (!changeUsername || !changeOldPassword || !changeNewPassword) {
      setError("Please fill in all required fields for password change")
      return
    }
    setChangeLoading(true)
    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, username, password_hash, role")
        .eq("username", changeUsername)
        .single()

      if (error || !data) {
        setError("User not found")
        return
      }

      const passwordValid = await verifyPassword(changeOldPassword, data.password_hash)
      if (!passwordValid) {
        setError("Old password is incorrect")
        return
      }

      if (data.role !== "founder") {
        if (!changeFounderPassword) {
          setError("Founder password is required for non-founder members.")
          return
        }
        const { data: founderUser, error: founderError } = await supabase
          .from("users")
          .select("password_hash")
          .eq("role", "founder")
          .limit(1)
          .maybeSingle()

        if (founderError || !founderUser) {
          setError("Unable to verify founder credentials. Please contact a founder.")
          return
        }

        const founderPasswordValid = await verifyPassword(changeFounderPassword, founderUser.password_hash)
        if (!founderPasswordValid) {
          setError("Founder password is incorrect.")
          return
        }
      }

      const { hash: newHash, salt: newSalt } = await hashPasswordWithPBKDF2(changeNewPassword)
      const finalHash = `${newHash}:${newSalt}`

      const { error: updateError } = await supabase
        .from("users")
        .update({ password_hash: finalHash })
        .eq("id", data.id)

      if (updateError) {
        setError(updateError.message || "Failed to update password")
        return
      }

      setSuccess("Password updated successfully!")
      setChangeUsername("")
      setChangeOldPassword("")
      setChangeNewPassword("")
      setChangeFounderPassword("")
      setShowChangePassword(false)
    } catch (err: any) {
      setError(err.message || "An error occurred while updating password.")
    } finally {
      setChangeLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)
    const founderStatusResolved = founderExists !== null

    try {
      if (isSignUp) {
        if (!username || !password || !fullName) {
          setError("Please fill in all required fields")
          setLoading(false)
          return
        }

        if (password.length < 6) {
          setError("Password must be at least 6 characters")
          setLoading(false)
          return
        }

        if (!founderStatusResolved) {
          setError("Please wait while we verify the founder status.")
          setLoading(false)
          return
        }

        if (role === "founder" && founderExists) {
          setError("A founder account already exists. Please log in or create a team account.")
          setLoading(false)
          return
        }

        if (role !== "founder") {
          if (!founderExists) {
            setError("Create the founder account before adding other team members.")
            setLoading(false)
            return
          }
          if (!founderPassword.trim()) {
            setError("Founder password is required to create non-founder accounts.")
            setLoading(false)
            return
          }
        }

        const { error } = await signUp(
          username,
          password,
          fullName,
          role,
          role !== "founder" ? founderPassword : undefined,
        )
        if (error) {
          setError(error.message)
        } else {
          setSuccess("Account created successfully! Redirecting...")
          setFounderPassword("")
          setTimeout(() => {
            router.push("/")
          }, 1000)
        }
      } else {
        if (!username || !password) {
          setError("Please enter username and password")
          setLoading(false)
          return
        }

        const { error } = await signIn(username, password)
        if (error) {
          setError(error.message)
        } else {
          router.push("/")
        }
      }
    } catch (err: any) {
      setError(err.message || "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#012faa] text-white">
        <div className="text-white/70">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#012faa] text-white font-sans relative overflow-hidden">
      {/* Wave Animation Background */}
      {useWaveBackground && (
        <div className="login-wave">
          <span></span>
          <span></span>
          <span></span>
        </div>
      )}

      {/* Static Background Gradient (when wave is disabled) */}
      {!useWaveBackground && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.08),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(255,255,255,0.08),transparent_40%)]" aria-hidden="true" />
      )}

      <div className="flex flex-col xl:flex-row min-h-screen relative z-10">
        {/* Info Section */}
        <section className="w-full xl:w-[60%] flex flex-col justify-center px-6 sm:px-10 lg:px-16 xl:px-20 py-8 xl:py-0">
          

          <div
            className={`max-w-4xl space-y-10 transition-all duration-700 ease-in-out ${
              fadeIn ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
          >
            <div className="space-y-3">
              <h1 className="text-[2.8rem] sm:text-[4rem] xl:text-[90px] font-semibold leading-none">
                Welcome
              </h1>
              <h2 className="text-[2.8rem] sm:text-[4rem] xl:text-[90px] font-semibold leading-tight">
                @teamkathirassociates
              </h2>
            </div>

            <div>
              <h3 className="text-[3.5rem] sm:text-[5rem] xl:text-[150px] font-semibold tracking-tight drop-shadow-lg">
                Horizon.
              </h3>
              <p className="mt-4 max-w-2xl text-base sm:text-lg text-white/80 leading-relaxed">
                Transform your workflow with an all-in-one platform for operational excellence.
              </p>
            </div>

            <div className="grid gap-4 sm:gap-6 pl-0 xl:pl-12">
              {featureHighlights.map((feature) => (
                <div key={feature} className="flex items-start gap-4">
                  <div className="w-8 h-8 bg-white/50 rounded-full flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 text-[#012faa] opacity-70" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <span className="text-white/80 text-lg leading-relaxed">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Auth Section */}
        <section className="w-full xl:w-[40%] flex flex-col items-end justify-center px-6 sm:px-10 lg:px-16 xl:px-20 py-10 xl:py-0">
          <div
            className={`w-full max-w-lg space-y-8 transition-all duration-700 ease-in-out ${
              fadeIn ? "opacity-100 translate-x-0" : "opacity-0 translate-x-6"
            }`}
          >
            <div className="space-y-2 text-left">
              <h4 className="text-3xl sm:text-4xl font-semibold text-white/90">
                {isSignUp ? "Create an account" : "Login to continue"}
              </h4>
              <p className="text-sm sm:text-base text-white/60">
                {isSignUp ? "Get started by creating your Horizon account." : "Enter your credentials to launch the dashboard."}
              </p>
            </div>

            {(error || success) && (
              <Alert
                className={`border ${
                  error ? "bg-red-500/10 border-red-400/40" : "bg-emerald-500/10 border-emerald-400/40"
                }`}
              >
                <AlertDescription className={error ? "text-red-100" : "text-emerald-100"}>
                  {error ?? success}
                </AlertDescription>
              </Alert>
            )}

            {!showChangePassword ? (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 bg-white/20 backdrop-blur-2xl rounded-[28px] p-8 shadow-[0_25px_80px_rgba(0,0,0,0.25)] border border-white/20"
              >
              {isSignUp && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-white/90 text-sm">
                      Full Name
                    </Label>
                    <Input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required={isSignUp}
                      placeholder="John Doe"
                      className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-white/90 text-sm">
                      Role
                    </Label>
                    <select
                      id="role"
                      value={role}
                      onChange={(e) => {
                        const nextRole = e.target.value as UserRole
                        setRole(nextRole)
                        setFounderPassword("")
                      }}
                      aria-label="Select user role"
                      className="h-11 w-full rounded-md border-none bg-white/90 text-slate-900 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#012faa]/60"
                      disabled={founderExists === null}
                    >
                      <option value="staff">Staff</option>
                      <option value="cashier">Cashier</option>
                      <option value="intern">Intern</option>
                      {!founderExists && <option value="founder">Founder</option>}
                    </select>
                  {founderExists && (
                    <p className="text-xs text-white/70">
                      A founder already exists. Provide the founder password below to authorize new team members.
                    </p>
                  )}
                  {!founderExists && founderExists !== null && (
                    <p className="text-xs text-white/70">
                      No founder found yet. Create the first founder account to manage your organization.
                    </p>
                  )}
                  </div>

                {role !== "founder" && founderExists && (
                  <div className="space-y-2">
                    <Label htmlFor="founderPassword" className="text-white/90 text-sm">
                      Founder Password (required for non-founder roles)
                    </Label>
                    <div className="relative">
                      <Input
                        id="founderPassword"
                        type={showFounderPassword ? "text" : "password"}
                        value={founderPassword}
                        onChange={(e) => setFounderPassword(e.target.value)}
                        placeholder="Enter existing founder password"
                        className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60 pr-12"
                      />
                      <button
                        type="button"
                        onClick={() => setShowFounderPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-3 flex items-center text-slate-500 hover:text-slate-700"
                        aria-label={showFounderPassword ? "Hide founder password" : "Show founder password"}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {showFounderPassword ? (
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7zm0 0L3 3m18 18l-.458-.458M15 12a3 3 0 10-6 0 3 3 0 016 0z"
                            />
                          ) : (
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7zm13.542 0a4 4 0 11-8 0 4 4 0 018 0z"
                            />
                          )}
                        </svg>
                      </button>
                    </div>
                    <p className="text-xs text-white/70">
                      Only founders can authorize new non-founder accounts. Enter the founder password to proceed.
                    </p>
                  </div>
                )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="username" className="text-white/90 text-sm">
                  Username
                </Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="Enter the username"
                  autoComplete="username"
                  autoFocus
                  className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-white/90 text-sm">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter the password"
                    minLength={6}
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-3 flex items-center text-slate-500 hover:text-slate-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      {showPassword ? (
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7zm0 0L3 3m18 18l-.458-.458M15 12a3 3 0 10-6 0 3 3 0 016 0z"
                        />
                      ) : (
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7zm13.542 0a4 4 0 11-8 0 4 4 0 018 0z"
                        />
                      )}
                    </svg>
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 bg-linear-to-r from-black via-black to-slate-900 hover:opacity-90 text-white text-base font-medium transition-all"
                disabled={loading}
              >
                {loading ? "Processing..." : isSignUp ? "Create Account" : "Launch Horizon"}
              </Button>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-3 text-sm text-white/80">
                <button
                  type="button"
                  onClick={() => {
                    setShowChangePassword(true)
                    setError(null)
                    setSuccess(null)
                  }}
                className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors"
                >
                  <span className="text-white/70">Update password</span>
                </button>
                <span className="hidden sm:inline">|</span>
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp)
                    setError(null)
                    setSuccess(null)
                    setFounderPassword("")
                  }}
                  className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors"
                >
                  <span className="text-white/70">{isSignUp ? "Sign in" : "Create new"}</span>
                </button>
              </div>
            </form>
            ) : (
              <div className="space-y-5 bg-white/20 backdrop-blur-2xl rounded-[28px] p-8 shadow-[0_25px_80px_rgba(0,0,0,0.25)] border border-white/20">
                <div className="space-y-2">
                  <Label htmlFor="change-username" className="text-white/90 text-sm">
                    Username
                  </Label>
                <Input
                  id="change-username"
                  value={changeUsername}
                  onChange={(e) => setChangeUsername(e.target.value)}
                  placeholder="Enter username"
                  className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60"
                />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="change-old-password" className="text-white/90 text-sm">
                    Current Password
                  </Label>
                  <Input
                    id="change-old-password"
                    type="password"
                    value={changeOldPassword}
                    onChange={(e) => setChangeOldPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="change-new-password" className="text-white/90 text-sm">
                    New Password
                  </Label>
                  <Input
                    id="change-new-password"
                    type="password"
                    value={changeNewPassword}
                    onChange={(e) => setChangeNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="change-founder-password" className="text-white/90 text-sm">
                    Founder Password (required for non-founder users)
                  </Label>
                  <Input
                    id="change-founder-password"
                    type="password"
                    value={changeFounderPassword}
                    onChange={(e) => setChangeFounderPassword(e.target.value)}
                    placeholder="Enter founder password if the user is not a founder"
                    className="h-11 bg-white/90 text-slate-900 border-transparent focus-visible:ring-2 focus-visible:ring-offset-0 focus-visible:ring-[#012faa]/60"
                  />
                  <p className="text-xs text-white/70">
                    Non-founder members need a founder to authorise the password change.
                  </p>
                </div>

                <Button
                  type="button"
                  onClick={handlePasswordChange}
                  className="w-full h-11 bg-linear-to-r from-black via-black to-slate-900 hover:opacity-90 text-white text-base font-medium transition-all"
                  disabled={changeLoading}
                >
                  {changeLoading ? "Updating..." : "Update Password"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-white/80 hover:text-white"
                  onClick={() => {
                    setShowChangePassword(false)
                    setError(null)
                    setSuccess(null)
                  }}
                >
                  Back to sign in
                </Button>
              </div>
            )}

            <div className="hidden md:block space-y-6 pt-4">
              {supportContacts.map((contact) => (
                <div key={contact.title} className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0 shadow-lg shadow-black/20">
                    {contact.icon}
                  </div>
                  <div className="text-left">
                    <p className="text-white text-base font-medium leading-tight">{contact.value}</p>
                    <p className="text-white/70 text-sm">{contact.title}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Background Toggle Button - Bottom Right */}
      <Button
        onClick={toggleWaveBackground}
        variant="ghost"
        size="icon"
        className="fixed bottom-6 right-6 h-12 w-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 text-white z-50 shadow-lg transition-all duration-300 hover:scale-110"
        aria-label={useWaveBackground ? "Switch to static background" : "Switch to animated wave background"}
        title={useWaveBackground ? "Switch to static background" : "Switch to animated wave background"}
      >
        {useWaveBackground ? (
          <Waves className="h-5 w-5" />
        ) : (
          <Palette className="h-5 w-5" />
        )}
      </Button>
    </div>
  )
}
