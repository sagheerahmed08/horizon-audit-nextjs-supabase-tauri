"use client"

import { useEffect, useMemo, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { useTheme } from "next-themes"
import { useToast } from "@/hooks/use-toast"
import { z } from "zod"
import { useSettings, SettingsState } from "@/hooks/useSettings"
import { getStoredThemeForUser, setStoredThemeForUser, type ThemePreference } from "@/lib/theme-preferences"
import { Skeleton } from "@/components/ui/skeleton"
import { OrganizationSettings } from "./OrganizationSettings"
import { BusinessTypes } from "./BusinessTypes"
import { QuotationItems } from "./QuotationItems"
import { AppearanceSettings } from "./AppearanceSettings"

const SettingsSchema = z.object({
  orgName: z.string().min(2, "Organization name is required"),
  address: z.string().min(5, "Address is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(6, "Phone number looks too short"),
  timezone: z.string().min(1, "Select a timezone"),
  businessTypes: z.array(z.string().min(1)).default([]),
  quotationItems: z.array(z.string().min(1)).default([]),
})

type SettingsErrors = Partial<Record<keyof SettingsState, string>>

export function SettingsView() {
  const { user } = useAuth()
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const [mounted, setMounted] = useState(false)
  const [errors, setErrors] = useState<SettingsErrors>({})

  const {
    settings,
    updateSettings,
    loading,
    saving,
    save,
    canManage,
    reload,
    businessTypeHelpers,
    quotationItemHelpers,
  } = useSettings({ userId: user?.id, role: user?.role })

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!mounted || !user?.username) return
    const stored = getStoredThemeForUser(user.username)
    if (stored && stored !== theme) {
      setTheme(stored)
    }
  }, [mounted, user?.username, theme, setTheme])

  const updateField = <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => {
    updateSettings({ [key]: value } as Partial<SettingsState>)
  }

  const handleSave = async () => {
    const dataToSave = {
      ...settings,
      quotationItems: quotationItems,
    }
    const parsed = SettingsSchema.safeParse(dataToSave)
    if (!parsed.success) {
      const fieldErrors: SettingsErrors = {}
      parsed.error.issues.forEach((issue) => {
        const path = issue.path[0] as keyof SettingsState
        if (path) {
          fieldErrors[path] = issue.message
        }
      })
      setErrors(fieldErrors)
      toast({ title: "Check the form", description: "Please fix validation errors before saving.", variant: "destructive" })
      return
    }

    setErrors({})
    try {
      await save(parsed.data)
      toast({ title: "Settings saved", description: "Organization details updated successfully." })
      await reload()
    } catch (error: any) {
      toast({
        title: "Unable to save",
        description: error?.message || "An unexpected error occurred.",
        variant: "destructive",
      })
    }
  }

  const handleThemeChange = (value: ThemePreference) => {
    setTheme(value)
    if (user?.username) {
      setStoredThemeForUser(user.username, value)
    }
  }

  const businessTypes = useMemo(() => settings.businessTypes ?? [], [settings.businessTypes])
  const quotationItems = useMemo(() => settings.quotationItems ?? [], [settings.quotationItems])

  const handleAddBusinessType = async (value: string) => {
    const trimmed = value.trim()
    if (!trimmed) return false
    const result = await businessTypeHelpers.add(trimmed)
    if (result.success) {
      toast({ title: "Type added", description: `${trimmed} is now available for clients.` })
      return true
    }
    if (result.message) {
      toast({ title: "Unable to add", description: result.message, variant: "destructive" })
    }
    return false
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <OrganizationSettings
        settings={settings}
        canManage={canManage}
        saving={saving}
        onChange={updateField}
        onSave={handleSave}
        errors={errors}
      />

      <BusinessTypes
        types={businessTypes}
        canManage={true}
        onAdd={handleAddBusinessType}
        onRemove={async (index) => {
          const removed = businessTypes[index]
          const result = await businessTypeHelpers.remove(index)
          if (result.success && removed) {
            toast({ title: "Type removed", description: `${removed} has been removed from the list.` })
            return true
          } else if (!result.success && result.message) {
            toast({ title: "Unable to remove", description: result.message, variant: "destructive" })
          }
          return false
        }}
      />

      <QuotationItems
        items={quotationItems}
        canManage={true}
        onAdd={async (value) => {
          const trimmed = value.trim()
          if (!trimmed) return false
          const result = await quotationItemHelpers.add(trimmed)
          if (result.success) {
            toast({ title: "Item added", description: `${trimmed} is now available for quotations.` })
            return true
          }
          if (result.message) {
            toast({ title: "Unable to add", description: result.message, variant: "destructive" })
          }
          return false
        }}
        onRemove={async (index) => {
          const removed = quotationItems[index]
          const result = await quotationItemHelpers.remove(index)
          if (result.success && removed) {
            toast({ title: "Item removed", description: `${removed} has been removed from the list.` })
            return true
          } else if (!result.success && result.message) {
            toast({ title: "Unable to remove", description: result.message, variant: "destructive" })
          }
          return false
        }}
      />

      <AppearanceSettings theme={(mounted ? theme : "system") as ThemePreference} onThemeChange={handleThemeChange} mounted={mounted} />
    </div>
  )
}

export default SettingsView
