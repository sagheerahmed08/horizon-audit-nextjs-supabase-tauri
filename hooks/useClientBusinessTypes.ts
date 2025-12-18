import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { DEFAULT_BUSINESS_TYPES } from "@/lib/clients/constants"

interface UseClientBusinessTypesResult {
  businessTypes: string[]
  loading: boolean
  addBusinessType: (label: string) => Promise<{ success: boolean; message?: string }>
}

export function useClientBusinessTypes(): UseClientBusinessTypesResult {
  const [businessTypes, setBusinessTypes] = useState<string[]>([...DEFAULT_BUSINESS_TYPES])
  const [settingsId, setSettingsId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from("settings")
      .select("id, business_types")
      .order("updated_at", { ascending: false })
      .limit(1)

    if (!error && data && data.length > 0) {
      const record = data[0]
      setSettingsId(record.id ?? null)
      if (Array.isArray(record.business_types) && record.business_types.length > 0) {
        setBusinessTypes(
          Array.from(new Set((record.business_types as string[]).map((value) => value.trim()).filter(Boolean))),
        )
      } else {
        setBusinessTypes([...DEFAULT_BUSINESS_TYPES])
      }
    } else {
      setSettingsId(null)
      setBusinessTypes([...DEFAULT_BUSINESS_TYPES])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const addBusinessType = useCallback(
    async (label: string) => {
      const trimmed = label.trim()
      if (!trimmed) {
        return { success: false, message: "Enter a business type." }
      }

      if (businessTypes.some((option) => option.toLowerCase() === trimmed.toLowerCase())) {
        return { success: false, message: "Business type already exists." }
      }

      const updated = [...businessTypes, trimmed]
      let error

      if (settingsId) {
        const { error: updateError } = await supabase.from("settings").update({ business_types: updated }).eq("id", settingsId)
        error = updateError
      } else {
        const { data, error: insertError } = await supabase
          .from("settings")
          .insert({ business_types: updated, user_id: null })
          .select("id")
          .single()
        error = insertError
        if (!error) {
          setSettingsId(data?.id ?? null)
        }
      }

      if (error) {
        return { success: false, message: error.message || "Failed to add business type." }
      }

      setBusinessTypes(updated)
      return { success: true }
    },
    [businessTypes, settingsId],
  )

  return {
    businessTypes,
    loading,
    addBusinessType,
  }
}

