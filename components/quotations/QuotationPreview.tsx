"use client"

import { useRef, useCallback, useEffect } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { formatCurrency, numberToWords } from "@/lib/quotations/utils"
import { generatePrintHTML, openPrintDialog } from "@/lib/quotations/print-utils"
import { useToast } from "@/hooks/use-toast"
import { toPng } from "html-to-image"
import { Copy, Download, Printer, Share2 } from "lucide-react"
import type { QuotationItem, OrganizationSettings } from "@/lib/quotations/types"

interface Client {
  id: number
  name: string
  email?: string
  address?: string
  phone?: string
}

interface QuotationPreviewProps {
  formData: {
    client_id: string
    issueDate: string
    expiryDate: string
    notes: string
  }
  items: QuotationItem[]
  selectedClient?: Client | null
  orgSettings: OrganizationSettings
  previewNumber: string
  isReady?: boolean
}

export function QuotationPreview({
  formData,
  items,
  selectedClient,
  orgSettings,
  previewNumber,
  isReady = false,
}: QuotationPreviewProps) {
  const { toast } = useToast()
  const previewRef = useRef<HTMLDivElement>(null)

  const total = items.reduce((sum, item) => sum + item.amount, 0)

  const generatePreviewPng = useCallback(async () => {
    if (typeof window === "undefined" || !previewRef.current) return null
    const node = previewRef.current
    const styles = window.getComputedStyle(node)
    const backgroundColor = styles.backgroundColor || window.getComputedStyle(document.body).backgroundColor || "#ffffff"
    return toPng(node, {
      cacheBust: true,
      backgroundColor,
    })
  }, [])

  const handleCopyPreview = useCallback(async () => {
    try {
      const dataUrl = await generatePreviewPng()
      if (!dataUrl) {
        throw new Error("Preview unavailable")
      }
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        "write" in navigator.clipboard &&
        typeof window !== "undefined" &&
        "ClipboardItem" in window
      ) {
        const response = await fetch(dataUrl)
        const blob = await response.blob()
        const item = new window.ClipboardItem({ [blob.type]: blob })
        await navigator.clipboard.write([item])
        toast({ title: "Preview copied", description: "Ready to paste in chat, docs, or email." })
      } else {
        throw new Error("Clipboard API not supported")
      }
    } catch (error) {
      console.error("Failed to copy preview", error)
      toast({
        title: "Unable to copy preview",
        description: "Your browser may not support copying images. Try downloading instead.",
        variant: "destructive",
      })
    }
  }, [generatePreviewPng, toast])

  const handleDownloadPreview = useCallback(async () => {
    try {
      const dataUrl = await generatePreviewPng()
      if (!dataUrl) {
        throw new Error("Preview unavailable")
      }
      const link = document.createElement("a")
      link.href = dataUrl
      link.download = `quotation-${previewNumber}.png`
      link.click()
      toast({ title: "Preview downloaded", description: "Saved as PNG in your downloads." })
    } catch (error) {
      console.error("Failed to download preview", error)
      toast({ title: "Download failed", description: "Please try again.", variant: "destructive" })
    }
  }, [generatePreviewPng, previewNumber, toast])

  const handlePrintPreview = useCallback(async () => {
    try {
      const htmlContent = generatePrintHTML({
        quotationNumber: previewNumber,
        issueDate: formData.issueDate,
        selectedClient: selectedClient
          ? {
              name: selectedClient.name,
              address: selectedClient.address,
              phone: selectedClient.phone,
            }
          : undefined,
        items,
        orgSettings,
        previewNumber,
      })
      openPrintDialog(htmlContent)
      toast({ title: "Print dialog opened", description: "Select your printer settings." })
    } catch (error) {
      console.error("Failed to print", error)
      toast({
        title: "Print failed",
        description: "Unable to open the print dialogue.",
        variant: "destructive",
      })
    }
  }, [formData.issueDate, selectedClient, items, orgSettings, previewNumber, toast])

  useEffect(() => {
    const handleCopyEvent = () => {
      handleCopyPreview()
    }
    const handleDownloadEvent = () => {
      handleDownloadPreview()
    }
    const handlePrintEvent = () => {
      handlePrintPreview()
    }

    window.addEventListener("quotation-preview:copy", handleCopyEvent)
    window.addEventListener("quotation-preview:download", handleDownloadEvent)
    window.addEventListener("quotation-preview:print", handlePrintEvent)

    return () => {
      window.removeEventListener("quotation-preview:copy", handleCopyEvent)
      window.removeEventListener("quotation-preview:download", handleDownloadEvent)
      window.removeEventListener("quotation-preview:print", handlePrintEvent)
    }
  }, [handleCopyPreview, handleDownloadPreview, handlePrintPreview])

  return (
    <aside className="lg:sticky lg:top-10 max-h-[calc(100vh-80px)] overflow-y-auto pr-2 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400">
      <div
        ref={previewRef}
        id="quotation-preview-pane"
        className="w-[340px] rounded-2xl border-2 border-gray-300 bg-white p-5 shadow-md max-h-[640px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400"
      >
        {/* Header Section */}
        <div className="mb-6 text-center">
          <div className="flex items-center justify-center mb-2">
            <Image src="/Logo.png" alt="Kathir Associates" width={160} height={50} className="h-16 w-auto object-contain" />
          </div>
          <div className="mt-3 text-xs leading-relaxed text-gray-900 font-medium uppercase">
            {orgSettings.address ? (
              <p className="uppercase">{orgSettings.address}</p>
            ) : (
              <p className="uppercase">22ND CHINNA KANNU CHETTY STREET KARAIKAL PUDUCHERRY 609602</p>
            )}
            <p className="mt-1 normal-case">Contact us : {orgSettings.phone || "+91 8940001742 +91 9629400488"}</p>
          </div>
        </div>

        {/* Quote and Bill No Section */}
        <div className="border-t-2 border-gray-400 pt-3 pb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-lg font-bold text-gray-900">Quote</span>
            <span className="text-xs font-medium text-gray-700">Bill No : {previewNumber}</span>
          </div>
          <div className="pt-2 space-y-1 text-xs text-gray-700">
            <p>
              Date :{" "}
              {formData.issueDate
                ? new Date(formData.issueDate).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : ""}
            </p>
            <div className="mt-2 space-y-1">
              <p className="font-semibold text-gray-900">Client detail :</p>
              <p className="ml-2">Name : {selectedClient ? selectedClient.name : "____________"}</p>
              <p className="ml-2">Address : {selectedClient?.address || "N/A"}</p>
              <p className="ml-2">Phone number : {selectedClient?.phone || "N/A"}</p>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="border-t-2 border-gray-400 mt-3 pt-3 min-h-[220px]">
          <table className="w-full text-xs text-gray-900">
            <thead>
              <tr className="border-b-2 border-gray-400">
                <th className="py-2 text-left font-bold text-gray-900">Item Name</th>
                <th className="py-2 text-right font-bold text-gray-900">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td className="py-3 text-left text-gray-500">______________</td>
                  <td className="py-3 text-right text-gray-500">{formatCurrency(0)}</td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-gray-300">
                    <td className="py-2 text-left">
                      <div className="font-medium text-gray-900">{item.description}</div>
                      {item.period && (
                        <div className="text-xs text-gray-500 mt-0.5 whitespace-pre-line wrap-break-word">{item.period}</div>
                      )}
                    </td>
                    <td className="py-2 text-right font-medium text-gray-900">{formatCurrency(item.amount)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-gray-400">
                <td className="py-3 text-left font-bold text-lg text-gray-900">TOTAL DUE</td>
                <td className="py-3 text-right font-bold text-lg text-gray-900">{formatCurrency(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        
        {/* In Words Section */}
        <div className="border-t-2 border-gray-400 mt-3 pt-3">
          <p className="text-xs text-gray-700">In Words : {total === 0 ? "Zero Only" : numberToWords(total)}</p>
        </div>

        {/* Signature Section */}
        <div className="mt-6 flex justify-end">
          <div className="text-right">
            <p className="text-xs text-gray-700 mb-2">Signature</p>
          
          </div>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs font-medium text-gray-600">Thank You For Visiting!</p>

      </div>
    </aside>
  )
}

