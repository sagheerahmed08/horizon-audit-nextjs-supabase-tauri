"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import { type SopCategory, type SopStatus, type SopRecord, type SopFileRecord } from "@/lib/sop/types"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { StatsGrid } from "@/components/shared/StatsGrid"
import { FileStack, CheckCircle2, DraftingCompass, Medal } from "lucide-react"
import { useSopService } from "./sop/hooks/useSopService"
import {
  SOPList,
  SOPEditDialog,
  SOPDetailDialog,
} from "./sop"
import type { SopListFilters, SopEditDialogState } from "./sop"
import { useToast } from "@/hooks/use-toast"
import { open } from "@tauri-apps/plugin-shell"
import { confirm as tauriConfirm } from "@tauri-apps/plugin-dialog"
import { isTauri } from "@tauri-apps/api/core"

const PAGE_SIZE = 15

type ToastPromiseMessages = {
  loading: string
  loadingDescription?: string
  success: string
  successDescription?: string
  error: string
  errorDescription?: string
}

const resolveErrorMessage = (error: unknown, fallback: string) => {
  if (!error) return fallback
  if (typeof error === "string") return error || fallback
  if (error instanceof Error) return error.message || fallback
  return fallback
}

export default function SOPView() {
  const { user } = useAuth()
  const isFounder = user?.role === "founder"
  const canManage = isFounder
  const { toast: pushToast } = useToast()
  const {
    listSops,
    getSopFiles,
    getLatestFile,
    getFileByVersion,
    createSop,
    updateSop,
    deleteSop,
    setDownloadVersion: updateDownloadVersion,
    deleteFile,
    uploadFiles,
  } = useSopService()

  const queryClient = useQueryClient()
  const {
    data: sopsData,
    isLoading: isSopsLoading,
    refetch: refetchSops,
  } = useQuery<SopRecord[]>({
    queryKey: ["sops"],
    queryFn: listSops,
  })

  const allSops = sopsData ?? []
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"all" | SopStatus>("all")
  const [categoryFilter, setCategoryFilter] = useState<"all" | SopCategory>("all")
  const [page, setPage] = useState(1)

  const [isDragOver, setIsDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [uploadTarget, setUploadTarget] = useState<SopRecord | null>(null)

  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingSop, setEditingSop] = useState<SopRecord | null>(null)
  const createInitialEditState = (): SopEditDialogState => ({
    title: "",
    category: "auditing",
    status: "draft",
    summary: "",
  })
  const [editForm, setEditForm] = useState<SopEditDialogState>(createInitialEditState())

  const [showDetailDialog, setShowDetailDialog] = useState(false)
  const [detailSop, setDetailSop] = useState<SopRecord | null>(null)
  const [downloadVersion, setDownloadVersionState] = useState<string | undefined>(undefined)

  const runToastPromise = useCallback(
    async <T,>(operation: () => Promise<T>, messages: ToastPromiseMessages): Promise<T> => {
      const pendingToast = pushToast({
        title: messages.loading,
        description: messages.loadingDescription,
        duration: 60000,
      })

      try {
        const result = await operation()
        pendingToast.update({
          id: pendingToast.id,
          title: messages.success,
          description: messages.successDescription,
          duration: 3000,
        })
        setTimeout(() => pendingToast.dismiss(), 1200)
        return result
      } catch (error) {
        pendingToast.update({
          id: pendingToast.id,
          title: messages.error,
          description: resolveErrorMessage(error, messages.errorDescription ?? "Something went wrong."),
          variant: "destructive",
          duration: 6000,
        })
        throw error
      }
    },
    [pushToast],
  )

  const {
    data: detailFilesData,
    isLoading: isDetailFilesLoading,
    isFetching: isDetailFilesFetching,
  } = useQuery<SopFileRecord[]>({
    queryKey: ["sop-files", detailSop?.id],
    queryFn: () => getSopFiles(detailSop!.id),
    enabled: Boolean(detailSop),
  })

  const detailFiles = detailFilesData ?? []
  const detailFilesLoading = detailSop ? isDetailFilesLoading || isDetailFilesFetching : false

  const filteredSops = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return allSops.filter((sop) => {
      if (!isFounder && sop.status !== "active") return false
      if (statusFilter !== "all" && sop.status !== statusFilter) return false
      if (categoryFilter !== "all" && sop.category !== categoryFilter) return false
      if (query && !sop.title.toLowerCase().includes(query)) return false
      return true
    })
  }, [allSops, searchQuery, statusFilter, categoryFilter, isFounder])

  const paginatedSops = useMemo(() => filteredSops.slice(0, page * PAGE_SIZE), [filteredSops, page])
  const hasMore = paginatedSops.length < filteredSops.length

  const refreshDetailSop = useCallback(
    async (sopId: string) => {
      const result = await refetchSops()
      const mapped = result.data ?? []
      const updated = mapped.find((record) => record.id === sopId)
      if (updated) {
        setDetailSop(updated)
        setUploadTarget(updated)
        setDownloadVersionState(updated.downloadVersion ?? updated.currentVersion)
      }
    },
    [refetchSops],
  )

  useEffect(() => {
    const channel = supabase
      .channel("sops-grid-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "sops" }, () =>
        queryClient.invalidateQueries({ queryKey: ["sops"] }),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [queryClient])

  const resetEditForm = () => {
    setEditingSop(null)
    setEditForm(createInitialEditState())
  }

  const openCreateDialog = () => {
    if (!canManage) return
    resetEditForm()
    setUploadTarget(null)
    setShowEditDialog(true)
  }

  const openEditDialog = (sop: SopRecord) => {
    if (!canManage) return
    setEditingSop(sop)
    setUploadTarget(sop)
    setEditForm({
      title: sop.title,
      category: sop.category,
      status: sop.status,
      summary: sop.summary || "",
    })
    setShowEditDialog(true)
  }

  const handleEditDialogChange = (open: boolean) => {
    setShowEditDialog(open)
    if (!open) {
      resetEditForm()
      setUploadTarget(null)
    }
  }

  const openDetailDialog = (sop: SopRecord) => {
    setDetailSop(sop)
    setUploadTarget(sop)
    setDownloadVersionState(sop.downloadVersion ?? sop.currentVersion)
    setShowDetailDialog(true)
  }

  const handleDetailDialogChange = (open: boolean) => {
    setShowDetailDialog(open)
    if (!open) {
      setDetailSop(null)
      setUploadTarget(null)
      if (detailSop?.id) {
        queryClient.removeQueries({ queryKey: ["sop-files", detailSop.id], exact: true })
      }
    }
  }

  const handleSubmitSop = async () => {
    if (!editForm.title.trim()) {
      pushToast({
        title: "Title required",
        description: "Please provide a name before saving the SOP.",
        variant: "destructive",
      })
      return
    }

    const payload = {
      title: editForm.title.trim(),
      category: editForm.category,
      status: editForm.status,
      summary: editForm.summary?.trim() || null,
      downloadVersion: editingSop?.downloadVersion || null,
    }

    try {
      if (editingSop) {
        await runToastPromise(
          () => updateSop(editingSop.id, payload),
          {
            loading: "Saving changes…",
            success: "SOP updated",
            successDescription: `${payload.title} has been updated.`,
            error: "Failed to update SOP",
            errorDescription: "Please try again.",
          },
        )
      } else {
        await runToastPromise(
          () => createSop(payload),
          {
            loading: "Creating SOP…",
            success: "SOP created",
            successDescription: `${payload.title} has been added.`,
            error: "Failed to create SOP",
            errorDescription: "Please try again.",
          },
        )
      }
      handleEditDialogChange(false)
      await refetchSops()
    } catch {
      // Toast already shown
    }
  }

  const handleDeleteSop = async (sop: SopRecord) => {
    if (!canManage) return
    
    // In Tauri, skip confirmation and delete directly
    // In web, show confirmation
    if (!isTauri()) {
      const confirmed = window.confirm(`Delete ${sop.title}? This will remove all associated files.`)
      if (!confirmed) return
    }

    try {
      await runToastPromise(
        () => deleteSop(sop.id),
        {
          loading: "Deleting SOP…",
          success: "SOP deleted",
          successDescription: `${sop.title} has been removed.`,
          error: "Deletion failed",
          errorDescription: "Unable to delete this SOP.",
        },
      )
      await refetchSops()
    } catch {
      // Toast reports error
    }
  }

  const handleDownloadLatest = useCallback(async (sop: SopRecord) => {
    try {
      const file = await getLatestFile(sop.id)
      if (!file) {
        pushToast({
          title: "No files available",
          description: "Upload a version before downloading.",
          variant: "destructive",
        })
        return
      }
      if (isTauri()) {
        await open(file.file_url)
      } else {
        window.open(file.file_url, "_blank")
      }
    } catch (error: any) {
      pushToast({
        title: "Download failed",
        description: resolveErrorMessage(error, "Unable to download file."),
        variant: "destructive",
      })
    }
  }, [getLatestFile])

  const handleDownloadVersion = useCallback(
    async (sopId: string, version: string) => {
      try {
        const file = await getFileByVersion(sopId, version)
        if (file) {
          if (isTauri()) {
            await open(file.file_url)
          } else {
            window.open(file.file_url, "_blank")
          }
          return
        }
        pushToast({
          title: "Version not found",
          description: "Downloading the latest version instead.",
        })
        const sop = allSops.find((item) => item.id === sopId)
        if (sop) {
          handleDownloadLatest(sop)
        }
      } catch (error: any) {
        pushToast({
          title: "Download failed",
          description: resolveErrorMessage(error, "Unable to download file."),
          variant: "destructive",
        })
      }
    },
    [allSops, getFileByVersion, handleDownloadLatest],
  )

  const handleStatusChange = useCallback(
    async (status: SopStatus) => {
      if (!detailSop || !canManage) return
      const currentId = detailSop.id
      const previousStatus = detailSop.status
      const statusLabel = status.replace(/^\w/, (char) => char.toUpperCase())

      setDetailSop((prev) => (prev ? { ...prev, status } : prev))
      try {
        await runToastPromise(
          async () => {
            await supabase
              .from("sops")
              .update({ status, last_updated: new Date().toISOString() })
              .eq("id", Number(currentId))
            await refetchSops()
            await refreshDetailSop(currentId)
          },
          {
            loading: "Updating status…",
            success: "Status updated",
            successDescription: `Marked as ${statusLabel}.`,
            error: "Failed to update status",
            errorDescription: "Please try again.",
          },
        )
      } catch {
        setDetailSop((prev) => (prev ? { ...prev, status: previousStatus } : prev))
      }
    },
    [canManage, detailSop, refreshDetailSop, refetchSops, runToastPromise],
  )

  const handleCategoryChange = useCallback(
    async (category: SopCategory) => {
      if (!detailSop || !canManage) return
      const currentId = detailSop.id
      const previousCategory = detailSop.category
      const categoryLabel = category.replace(/^\w/, (char) => char.toUpperCase())

      setDetailSop((prev) => (prev ? { ...prev, category } : prev))
      try {
        await runToastPromise(
          async () => {
            await supabase
              .from("sops")
              .update({ category, last_updated: new Date().toISOString() })
              .eq("id", Number(currentId))
            await refetchSops()
            await refreshDetailSop(currentId)
          },
          {
            loading: "Updating category…",
            success: "Category updated",
            successDescription: `Set to ${categoryLabel}.`,
            error: "Failed to update category",
            errorDescription: "Please try again.",
          },
        )
      } catch {
        setDetailSop((prev) => (prev ? { ...prev, category: previousCategory } : prev))
      }
    },
    [canManage, detailSop, refreshDetailSop, refetchSops, runToastPromise],
  )

  const handleDeleteFile = useCallback(
    async (file: SopFileRecord) => {
      if (!canManage || !detailSop) return
      
      // In Tauri, skip confirmation and delete directly
      // In web, show confirmation
      if (!isTauri()) {
        const confirmed = window.confirm(`Delete ${file.file_name}?`)
        if (!confirmed) return
      }

      try {
        const currentId = detailSop.id
        await runToastPromise(
          async () => {
            await deleteFile(file)
            await queryClient.invalidateQueries({ queryKey: ["sop-files", currentId] })
            await refreshDetailSop(currentId)
          },
          {
            loading: "Deleting file…",
            success: "File removed",
            successDescription: `${file.file_name} deleted.`,
            error: "Failed to delete file",
            errorDescription: "Please try again.",
          },
        )
      } catch (error) {
        console.error('Error during file deletion:', error)
        // toast handles the error
      }
    },
    [canManage, deleteFile, detailSop, queryClient, refreshDetailSop, runToastPromise],
  )

  const handleSetDownloadVersion = useCallback(
    async (file: SopFileRecord) => {
      if (!canManage || !detailSop) return
      const currentId = detailSop.id
      const previousVersion = downloadVersion
      setDownloadVersionState(file.version)
      try {
        await runToastPromise(
          async () => {
            await updateDownloadVersion(currentId, file.version)
            await refreshDetailSop(currentId)
          },
          {
            loading: "Updating default version…",
            success: "Download version set",
            successDescription: `${file.version} is now the primary download.`,
            error: "Failed to update version",
            errorDescription: "Please try again.",
          },
        )
      } catch {
        setDownloadVersionState(previousVersion)
      }
    },
    [canManage, detailSop, downloadVersion, refreshDetailSop, runToastPromise, updateDownloadVersion],
  )

  const handleDownloadFile = async (file: SopFileRecord) => {
    if (!file.file_url) return
    if (isTauri()) {
      await open(file.file_url)
    } else {
      window.open(file.file_url, "_blank")
    }
  }

  const handleUploadFiles = useCallback(
    async (files: File[], targetSop?: SopRecord) => {
      if (!canManage) {
        pushToast({
          title: "Access restricted",
          description: "Only founders can upload SOP files.",
          variant: "destructive",
        })
        return
      }
      if (files.length === 0) return
      const sop = targetSop ?? uploadTarget ?? detailSop
      if (!sop) {
        pushToast({
          title: "Save SOP first",
          description: "Create the SOP before uploading files.",
          variant: "destructive",
        })
        return
      }
      setUploading(true)
      try {
        const fileCount = files.length
        await runToastPromise(
          async () => {
            await uploadFiles({
              sopId: sop.id,
              files,
              startingVersion: sop.currentVersion,
            })
            await queryClient.invalidateQueries({ queryKey: ["sop-files", sop.id] })
            await refetchSops()
            await refreshDetailSop(sop.id)
          },
          {
            loading: fileCount > 1 ? "Uploading files…" : "Uploading file…",
            success: "Upload complete",
            successDescription:
              fileCount > 1 ? `${fileCount} files uploaded.` : "File uploaded successfully.",
            error: "Upload failed",
            errorDescription: "Please try again.",
          },
        )
      } catch {
        // handled by toast
      } finally {
        setUploading(false)
      }
    },
    [
      canManage,
      detailSop,
      queryClient,
      refetchSops,
      refreshDetailSop,
      runToastPromise,
      uploadFiles,
      uploadTarget,
    ],
  )

  const handleFileInputChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files) return
    const files = Array.from(event.target.files)
    await handleUploadFiles(files)
    event.target.value = ""
  }

  const handleDrop = useCallback(
    async (event: React.DragEvent<HTMLDivElement>, target?: SopRecord | null) => {
      event.preventDefault()
      setIsDragOver(false)
      if (!canManage) {
        return
      }
      const files = Array.from(event.dataTransfer.files)
      await handleUploadFiles(files, target ?? uploadTarget ?? detailSop ?? undefined)
    },
    [canManage, detailSop, handleUploadFiles, uploadTarget],
  )

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!canManage) return
    setIsDragOver(true)
  }

  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    if (!canManage) return
    setIsDragOver(false)
  }

  const handleUploadClick = useCallback(() => {
    if (!canManage) return
    fileInputRef.current?.click()
  }, [canManage])

  const handleEditDialogDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      handleDrop(event, uploadTarget ?? editingSop ?? null)
    },
    [editingSop, handleDrop, uploadTarget],
  )

  const filtersState: SopListFilters = {
    query: searchQuery,
    status: statusFilter,
    category: categoryFilter,
  }

  const handleFiltersChange = useCallback((next: SopListFilters) => {
    setSearchQuery(next.query)
    setStatusFilter(next.status)
    setCategoryFilter(next.category)
    setPage(1)
  }, [])

  const totalSops = filteredSops.length
  const activeSops = filteredSops.filter((s) => s.status === "active").length
  const draftSops = filteredSops.filter((s) => s.status === "draft").length
  const achievedSops = filteredSops.filter((s) => s.status === "achieved").length

  const statsItems = useMemo(
    () => [
      {
        key: "total",
        label: "Total SOPs",
        value: totalSops,
        icon: FileStack,
        accentClassName: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
        asButton: true,
        isActive: statusFilter === "all",
      },
      {
        key: "active",
        label: "Active SOPs",
        value: activeSops,
        icon: CheckCircle2,
        accentClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
        asButton: true,
        isActive: statusFilter === "active",
      },
      {
        key: "draft",
        label: "Draft SOPs",
        value: draftSops,
        icon: DraftingCompass,
        accentClassName: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
        asButton: true,
        isActive: statusFilter === "draft",
      },
      {
        key: "achieved",
        label: "Achieved SOPs",
        value: achievedSops,
        icon: Medal,
        accentClassName: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
        asButton: true,
        isActive: statusFilter === "achieved",
      },
    ],
    [totalSops, activeSops, draftSops, achievedSops, statusFilter],
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5">
        {isFounder && (
          <StatsGrid
            items={statsItems}
            onItemSelect={(key) => {
              if (key === "total") {
                setStatusFilter("all")
              } else if (key === "active") {
                setStatusFilter("active")
              } else if (key === "draft") {
                setStatusFilter("draft")
              } else if (key === "achieved") {
                setStatusFilter("achieved")
              }
            }}
          />
        )}

        {canManage && (
          <div className="flex justify-end">
            <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
              + Create SOP
            </Button>
          </div>
        )}
      </div>

      <SOPList
        sops={paginatedSops}
        loading={isSopsLoading}
        hasMore={hasMore}
        totalCount={allSops.length}
        filteredCount={filteredSops.length}
        filters={filtersState}
        onFiltersChange={handleFiltersChange}
        onLoadMore={() => setPage((prev) => prev + 1)}
        onOpenDetail={openDetailDialog}
        onEdit={openEditDialog}
        onDelete={handleDeleteSop}
        onDownloadLatest={handleDownloadLatest}
        onDownloadVersion={handleDownloadVersion}
        canManage={canManage}
      />

      <SOPEditDialog
        open={showEditDialog}
        sop={editingSop}
        canManage={canManage}
        formState={editForm}
        isDragOver={isDragOver}
        uploading={uploading}
        fileInputRef={fileInputRef}
        onOpenChange={handleEditDialogChange}
        onFormChange={setEditForm}
        onSubmit={handleSubmitSop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleEditDialogDrop}
        onUploadClick={handleUploadClick}
        onFileInputChange={handleFileInputChange}
      />

      <SOPDetailDialog
        open={showDetailDialog}
        sop={detailSop}
        files={detailFiles}
        filesLoading={detailFilesLoading}
        canManage={canManage}
        downloadVersion={downloadVersion}
        onOpenChange={handleDetailDialogChange}
        onStatusChange={handleStatusChange}
        onCategoryChange={handleCategoryChange}
        onSetDownloadVersion={handleSetDownloadVersion}
        onDeleteFile={handleDeleteFile}
        onDownloadFile={handleDownloadFile}
      />
    </div>
  )
}
