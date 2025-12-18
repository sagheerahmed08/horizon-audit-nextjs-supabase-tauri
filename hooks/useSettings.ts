import { useCallback, useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { UserRole } from "@/lib/auth-context"

export type SettingsState = {
  orgName: string
  address: string
  email: string
  phone: string
  timezone: string
  businessTypes: string[]
  quotationItems: string[]
}

type BusinessTypeResult = { success: boolean; message?: string }
type QuotationItemResult = { success: boolean; message?: string }

const DEFAULT_SETTINGS: SettingsState = {
  orgName: "Kathir Associates",
  address: "22nd, Chinna Kannu Chetty Street, Karaikal, Puducherry 609602",
  email: "Kathirassociates@gmail.com",
  phone: "+91 9629400488",
  timezone: "Asia/Kolkata",
  businessTypes: [],
  quotationItems: ["GST Filing", "Income Tax Filing"],
}

interface UseSettingsOptions {
  userId?: number
  role?: UserRole | null
}

export function useSettings({ userId, role }: UseSettingsOptions) {
  const [settings, setSettings] = useState<SettingsState>({ 
    ...DEFAULT_SETTINGS, 
    businessTypes: [...DEFAULT_SETTINGS.businessTypes],
    quotationItems: [...DEFAULT_SETTINGS.quotationItems],
  })
  const [settingsId, setSettingsId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const canManage = role === "founder"

  const load = useCallback(async () => {
    if (!userId) {
      setLoading(false)
      return
    }

    setLoading(true)
    try {
      let { data, error } = await supabase
        .from("settings")
        .select("id, org_name, address, email, phone, timezone, business_types, quotation_items")
        .is("user_id", null)
        .order("updated_at", { ascending: false })
        .limit(1)

      if (error && error.code !== "PGRST116") {
        console.error("Failed to load shared settings", error)
      }

      if ((!data || data.length === 0) && !error) {
        const fallback = await supabase
          .from("settings")
          .select("id, org_name, address, email, phone, timezone, business_types, quotation_items")
          .order("updated_at", { ascending: false })
          .limit(1)
        data = fallback.data ?? []
      }

      if (data && data.length > 0) {
        const record = data[0]
        setSettingsId(record.id ?? null)
        setSettings({
          orgName: record.org_name || DEFAULT_SETTINGS.orgName,
          address: record.address || DEFAULT_SETTINGS.address,
          email: record.email || DEFAULT_SETTINGS.email,
          phone: record.phone || DEFAULT_SETTINGS.phone,
          timezone: record.timezone || DEFAULT_SETTINGS.timezone,
          businessTypes:
            Array.isArray(record.business_types) && record.business_types.length > 0
              ? [...record.business_types]
              : [...DEFAULT_SETTINGS.businessTypes],
          quotationItems:
            Array.isArray(record.quotation_items) && record.quotation_items.length > 0
              ? [...record.quotation_items]
              : [...DEFAULT_SETTINGS.quotationItems],
        })
      } else {
        setSettingsId(null)
        setSettings({ 
          ...DEFAULT_SETTINGS, 
          businessTypes: [...DEFAULT_SETTINGS.businessTypes],
          quotationItems: [...DEFAULT_SETTINGS.quotationItems],
        })
      }
    } catch (error) {
      console.error("Unexpected error loading settings", error)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (userId) {
      load()
    } else {
      setLoading(false)
    }
  }, [userId, load])

  const updateSettings = useCallback((updater: Partial<SettingsState> | ((prev: SettingsState) => SettingsState)) => {
    setSettings((prev) => {
      if (typeof updater === "function") {
        return updater(prev)
      }
      return { ...prev, ...updater }
    })
  }, [])

  const save = useCallback(
    async (state: SettingsState) => {
      if (!canManage) {
        throw new Error("Only founders can update organization settings")
      }

      setSaving(true)
      const payload = {
        org_name: state.orgName,
        address: state.address,
        email: state.email,
        phone: state.phone,
        timezone: state.timezone,
        user_id: null,
        business_types: state.businessTypes
          .map((entry) => entry.trim())
          .filter((entry, index, arr) => entry.length > 0 && arr.indexOf(entry) === index),
        quotation_items: state.quotationItems
          .map((entry) => entry.trim())
          .filter((entry, index, arr) => entry.length > 0 && arr.indexOf(entry) === index),
      }

      try {
        let sharedId = settingsId
        if (sharedId) {
          const { error } = await supabase.from("settings").update(payload).eq("id", sharedId)
          if (error) throw error
        } else {
          const { data, error } = await supabase.from("settings").insert(payload).select("id").single()
          if (error) throw error
          sharedId = data?.id ?? null
          setSettingsId(sharedId)
        }

        if (sharedId !== null) {
          const { error } = await supabase.from("settings").update(payload).not("id", "eq", sharedId)
          if (error) throw error
        }
      } catch (error) {
        throw error
      } finally {
        setSaving(false)
      }
    },
    [canManage, settingsId],
  )

  const persistBusinessTypes = useCallback(
    async (types: string[]): Promise<BusinessTypeResult> => {
      // Allow all users to manage business types

      const payload = {
        org_name: settings.orgName,
        address: settings.address,
        email: settings.email,
        phone: settings.phone,
        timezone: settings.timezone,
        user_id: null,
        business_types: types.map((entry) => entry.trim()).filter((entry, index, arr) => entry.length > 0 && arr.indexOf(entry) === index),
        quotation_items: settings.quotationItems.map((entry) => entry.trim()).filter((entry, index, arr) => entry.length > 0 && arr.indexOf(entry) === index),
      }

      try {
        let targetId = settingsId
        if (targetId) {
          const { error } = await supabase.from("settings").update(payload).eq("id", targetId)
          if (error) throw error
        } else {
          const { data, error } = await supabase.from("settings").insert(payload).select("id").single()
          if (error) throw error
          targetId = data?.id ?? null
          setSettingsId(targetId)
        }

        setSettings((prev) => ({ ...prev, businessTypes: types }))
        return { success: true }
      } catch (error: any) {
        console.error("Error updating business types", error)
        return {
          success: false,
          message: error?.message || "Failed to update business types.",
        }
      }
    },
    [canManage, settings, settingsId],
  )

  const businessTypeHelpers = useMemo(
    () => ({
      add: async (type: string): Promise<BusinessTypeResult> => {
        const trimmed = type.trim()
        if (!trimmed) {
          return { success: false, message: "Enter a business type." }
        }
        if (settings.businessTypes.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
          return { success: false, message: "Business type already exists." }
        }
        const next = [...settings.businessTypes, trimmed]
        return persistBusinessTypes(next)
      },
      remove: async (index: number): Promise<BusinessTypeResult> => {
        if (index < 0 || index >= settings.businessTypes.length) {
          return { success: false, message: "Unable to remove that business type." }
        }
        const next = settings.businessTypes.filter((_, idx) => idx !== index)
        return persistBusinessTypes(next)
      },
    }),
    [persistBusinessTypes, settings.businessTypes],
  )

  const persistQuotationItems = useCallback(
    async (items: string[]): Promise<QuotationItemResult> => {
      // Allow all users to manage quotation items

      const payload = {
        org_name: settings.orgName,
        address: settings.address,
        email: settings.email,
        phone: settings.phone,
        timezone: settings.timezone,
        user_id: null,
        business_types: settings.businessTypes.map((entry) => entry.trim()).filter((entry, index, arr) => entry.length > 0 && arr.indexOf(entry) === index),
        quotation_items: items.map((entry) => entry.trim()).filter((entry, index, arr) => entry.length > 0 && arr.indexOf(entry) === index),
      }

      try {
        let targetId = settingsId
        if (targetId) {
          const { error } = await supabase.from("settings").update(payload).eq("id", targetId)
          if (error) throw error
        } else {
          const { data, error } = await supabase.from("settings").insert(payload).select("id").single()
          if (error) throw error
          targetId = data?.id ?? null
          setSettingsId(targetId)
        }

        setSettings((prev) => ({ ...prev, quotationItems: items }))
        return { success: true }
      } catch (error: any) {
        console.error("Error updating quotation items", error)
        return {
          success: false,
          message: error?.message || "Failed to update quotation items.",
        }
      }
    },
    [settings, settingsId],
  )

  const quotationItemHelpers = useMemo(
    () => ({
      add: async (item: string): Promise<QuotationItemResult> => {
        const trimmed = item.trim()
        if (!trimmed) {
          return { success: false, message: "Enter a quotation item." }
        }
        if (settings.quotationItems.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
          return { success: false, message: "Quotation item already exists." }
        }
        const next = [...settings.quotationItems, trimmed]
        // Allow all users to add quotation items
        return persistQuotationItems(next)
      },
      remove: async (index: number): Promise<QuotationItemResult> => {
        if (index < 0 || index >= settings.quotationItems.length) {
          return { success: false, message: "Unable to remove that quotation item." }
        }
        const next = settings.quotationItems.filter((_, idx) => idx !== index)
        // Allow all users to remove quotation items
        return persistQuotationItems(next)
      },
    }),
    [persistQuotationItems, settings.quotationItems],
  )

  return {
    settings,
    updateSettings,
    setSettings,
    loading,
    saving,
    save,
    canManage,
    reload: load,
    businessTypeHelpers,
    quotationItemHelpers,
  }
}

export { DEFAULT_SETTINGS }
