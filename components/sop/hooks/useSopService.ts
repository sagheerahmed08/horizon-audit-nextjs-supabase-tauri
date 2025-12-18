import { useCallback } from "react"
import { supabase } from "@/lib/supabase"
import {
  SOP_ALLOWED_EXTENSIONS,
  getStoragePathFromUrl,
  mapSopFileRowToRecord,
  mapSopRowToRecord,
  nextMinorVersion,
  sanitizeFileName,
} from "@/lib/sop/utils"
import { SOP_BUCKET, SOP_CATEGORIES, type SopFileRecord, type SopRecord, type SopStatus } from "@/lib/sop/types"

type CreateSopPayload = {
  title: string
  category: string
  status: SopStatus
  summary?: string | null
  downloadVersion?: string | null
}

type UpdateSopPayload = CreateSopPayload

export function useSopService() {
  const listSops = useCallback(async (): Promise<SopRecord[]> => {
    const { data, error } = await supabase
      .from("sops")
      .select("id, title, category, status, version, summary, last_updated, download_version")
      .order("last_updated", { ascending: false })
    if (error) throw error
    return (data ?? []).map(mapSopRowToRecord)
  }, [])

  const getSopFiles = useCallback(async (sopId: string): Promise<SopFileRecord[]> => {
    const { data, error } = await supabase
      .from("sop_files")
      .select("id, sop_id, file_name, file_url, file_path, version, notes, created_at")
      .eq("sop_id", Number(sopId))
      .order("created_at", { ascending: false })
    if (error) throw error
    return (data ?? []).map(mapSopFileRowToRecord)
  }, [])

  const getLatestFile = useCallback(async (sopId: string): Promise<SopFileRecord | null> => {
    const { data, error } = await supabase
      .from("sop_files")
      .select("id, sop_id, file_name, file_url, file_path, version, notes, created_at")
      .eq("sop_id", Number(sopId))
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error) throw error
    return data ? mapSopFileRowToRecord(data) : null
  }, [])

  const getFileByVersion = useCallback(async (sopId: string, version: string): Promise<SopFileRecord | null> => {
    const variants = [version, version.startsWith("v") ? version.slice(1) : `v${version}`]
    for (const variant of variants) {
      const { data, error } = await supabase
        .from("sop_files")
        .select("id, sop_id, file_name, file_url, file_path, version, notes, created_at")
        .eq("sop_id", Number(sopId))
        .eq("version", variant)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      if (data) return mapSopFileRowToRecord(data)
    }
    return null
  }, [])

  const createSop = useCallback(
    async (payload: CreateSopPayload): Promise<SopRecord> => {
      // Don't set last_updated explicitly - let the database default handle it
      const insertPayload: any = {
        title: payload.title,
        category: payload.category,
        status: payload.status,
      }
      
      // Only include optional fields if they have values
      if (payload.summary) {
        insertPayload.summary = payload.summary
      }
      if (payload.downloadVersion) {
        insertPayload.download_version = payload.downloadVersion
      }
      
      // Version has a default in the database, but we'll set it explicitly
      insertPayload.version = "v1.0"
      console.log("Creating SOP with payload:", JSON.stringify(insertPayload, null, 2))
      
      // Validate payload before sending
      if (!insertPayload.title || !insertPayload.title.trim()) {
        throw new Error("Title is required")
      }
      if (!insertPayload.category) {
        throw new Error("Category is required")
      }
      if (!insertPayload.status) {
        throw new Error("Status is required")
      }
      
      // Use categories from types to ensure consistency
      const validCategories = SOP_CATEGORIES as readonly string[]
      if (!validCategories.includes(insertPayload.category)) {
        throw new Error(`Invalid category. Must be one of: ${validCategories.join(', ')}`)
      }
      
      const validStatuses = ['draft','active','achieved','archived']
      if (!validStatuses.includes(insertPayload.status)) {
        throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`)
      }
      
      try {
        const { data, error } = await supabase
          .from("sops")
          .insert(insertPayload)
          .select("id, title, category, status, version, summary, last_updated, download_version")
          .single()
        
        if (error) {
          // Log all available error information
          const errorInfo = {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
            // Try to get error as string
            errorString: String(error),
            errorKeys: error ? Object.keys(error) : [],
            errorJSON: JSON.stringify(error, null, 2),
          }
          console.error("SOP creation error details:", errorInfo)
          console.error("Full error object:", error)
          
          // Provide more helpful error messages
          let errorMessage = "Failed to create SOP."
          if (error.code === '42501') {
            errorMessage = "Permission denied. Please ensure RLS policies are correctly set up."
          } else if (error.code === '23505') {
            errorMessage = "A SOP with this title already exists."
          } else if (error.code === '23514') {
            errorMessage = `Invalid data: ${error.message || 'Check category and status values'}`
          } else if (error.message) {
            errorMessage = error.message
          } else if (error.details) {
            errorMessage = error.details
          } else if (error.hint) {
            errorMessage = error.hint
          }
          
          throw new Error(errorMessage)
        }
        
        if (!data) {
          throw new Error("SOP was created but no data was returned.")
        }
        
        return mapSopRowToRecord(data)
      } catch (err) {
        // Catch any errors that might not be properly formatted
        console.error("SOP creation exception:", err)
        if (err instanceof Error) {
          throw err
        }
        throw new Error(`Failed to create SOP: ${String(err)}`)
      }
    },
    [],
  )

  const updateSop = useCallback(
    async (id: string, payload: UpdateSopPayload): Promise<SopRecord> => {
      const { data, error } = await supabase
        .from("sops")
        .update({
          title: payload.title,
          category: payload.category,
          status: payload.status,
          summary: payload.summary ?? null,
          download_version: payload.downloadVersion ?? null,
          last_updated: new Date().toISOString(),
        })
        .eq("id", Number(id))
        .select("id, title, category, status, version, summary, last_updated, download_version")
        .single()
      if (error) throw error
      return mapSopRowToRecord(data)
    },
    [],
  )

  const deleteSop = useCallback(async (id: string) => {
    // First, get all files associated with this SOP
    const { data: files, error: filesError } = await supabase
      .from("sop_files")
      .select("id, file_path, file_url")
      .eq("sop_id", Number(id))

    if (filesError) throw filesError

    // Delete all files from storage
    if (files && files.length > 0) {
      const storagePaths = files
        .map(f => f.file_path || getStoragePathFromUrl(f.file_url))
        .filter(Boolean) as string[]

      if (storagePaths.length > 0) {
        const { error: storageError } = await supabase.storage
          .from(SOP_BUCKET)
          .remove(storagePaths)
        if (storageError) throw storageError
      }

      // Delete file records from database
      const { error: fileDeleteError } = await supabase
        .from("sop_files")
        .delete()
        .eq("sop_id", Number(id))
      if (fileDeleteError) throw fileDeleteError
    }

    // Finally, delete the SOP record
    const { error } = await supabase.from("sops").delete().eq("id", Number(id))
    if (error) throw error
  }, [])

  const setDownloadVersion = useCallback(async (id: string, version: string) => {
    const { error } = await supabase
      .from("sops")
      .update({ download_version: version, last_updated: new Date().toISOString() })
      .eq("id", Number(id))
    if (error) throw error
  }, [])

  const promoteVersion = useCallback(async (id: string, version: string) => {
    const { error } = await supabase
      .from("sops")
      .update({ version, last_updated: new Date().toISOString() })
      .eq("id", Number(id))
    if (error) throw error
  }, [])

  const deleteFile = useCallback(async (file: SopFileRecord) => {
    console.log('=== DELETE FILE START ===')
    console.log('File:', file)

    // Try to get storage path
    let storagePath = file.file_path
    if (!storagePath) {
      storagePath = getStoragePathFromUrl(file.file_url)
      console.log('Extracted path from URL:', storagePath)
    } else {
      console.log('Using file_path:', storagePath)
    }

    // Delete from storage
    if (storagePath) {
      console.log('Deleting from bucket:', SOP_BUCKET, 'path:', storagePath)
      const { data, error: storageError } = await supabase.storage
        .from(SOP_BUCKET)
        .remove([storagePath])

      console.log('Storage delete result:', { data, error: storageError })

      if (storageError) {
        console.error('Storage error:', storageError)
        throw new Error(`Storage deletion failed: ${storageError.message}`)
      }
      console.log('✓ Storage deletion complete')
    }

    // Delete from database
    console.log('Deleting from database, id:', file.id)
    const { error } = await supabase.from("sop_files").delete().eq("id", Number(file.id))
    if (error) {
      console.error('Database error:', error)
      throw new Error(`Database deletion failed: ${error.message}`)
    }
    console.log('✓ Database deletion complete')
    console.log('=== DELETE FILE END ===')
  }, [])

  const uploadFiles = useCallback(
    async ({
      sopId,
      files,
      startingVersion,
    }: {
      sopId: string
      files: File[]
      startingVersion: string
    }): Promise<{ inserted: SopFileRecord[]; nextVersion: string }> => {
      if (files.length === 0) return { inserted: [], nextVersion: startingVersion }

      let currentVersion = startingVersion
      const inserted: SopFileRecord[] = []

      for (const file of files) {
        const extension = file.name.split(".").pop()?.toLowerCase()
        if (!extension || !SOP_ALLOWED_EXTENSIONS.includes(extension as (typeof SOP_ALLOWED_EXTENSIONS)[number])) {
          throw new Error(`Unsupported file type: ${file.name}`)
        }

        currentVersion = nextMinorVersion(currentVersion)

        const sanitizedName = sanitizeFileName(file.name)
        const path = `${sopId}/${Date.now()}-${sanitizedName}`
        const { error: uploadError } = await supabase.storage.from(SOP_BUCKET).upload(path, file, {
          cacheControl: "3600",
          upsert: false,
        })
        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage.from(SOP_BUCKET).getPublicUrl(path)
        const publicUrl = urlData?.publicUrl

        const { data, error } = await supabase
          .from("sop_files")
          .insert({
            sop_id: Number(sopId),
            file_name: file.name,
            file_url: publicUrl,
            file_path: path,
            version: currentVersion,
            notes: null,
          })
          .select("id, sop_id, file_name, file_url, file_path, version, notes, created_at")
          .single()
        if (error) throw error
        inserted.push(mapSopFileRowToRecord(data))
      }

      const { error } = await supabase
        .from("sops")
        .update({
          version: currentVersion,
          download_version: currentVersion,
          last_updated: new Date().toISOString(),
        })
        .eq("id", Number(sopId))
      if (error) throw error

      return { inserted, nextVersion: currentVersion }
    },
    [],
  )

  return {
    listSops,
    getSopFiles,
    getLatestFile,
    getFileByVersion,
    createSop,
    updateSop,
    deleteSop,
    setDownloadVersion,
    promoteVersion,
    deleteFile,
    uploadFiles,
  }
}
