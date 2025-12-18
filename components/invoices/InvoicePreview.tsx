"use client"

import { useRef, useCallback, useEffect } from "react"
import Image from "next/image"
import { formatCurrency, numberToWords } from "@/lib/invoices/utils"
import { generatePrintHTML, openPrintDialog } from "@/lib/invoices/print-utils"
import { useToast } from "@/hooks/use-toast"
import { toPng } from "html-to-image"
import type { InvoiceItem, OrganizationSettings } from "@/lib/invoices/types"

interface Client {
  id: number
  name: string
  email?: string
  address?: string
  phone?: string
}

interface InvoicePreviewProps {
  formData: {
    client_id: string
    issueDate: string
    notes: string
    modeOfPayment: string
  }
  items: InvoiceItem[]
  selectedClient?: Client | null
  orgSettings: OrganizationSettings
  previewNumber: string
}

export function InvoicePreview({
  formData,
  items,
  selectedClient,
  orgSettings,
  previewNumber,
}: InvoicePreviewProps) {
  const { toast } = useToast()
  const previewRef = useRef<HTMLDivElement>(null)

  const total = items.reduce((sum, item) => sum + item.amount, 0)

  const generatePreviewPng = useCallback(async () => {
    if (typeof window === "undefined" || !previewRef.current) return null
    const originalNode = previewRef.current
    
    // Temporarily modify the original element's styles for capture
    const originalStyles: { element: HTMLElement; styles: { [key: string]: string } }[] = []
    
    // Store original styles and apply white background with black text
    const allElements = originalNode.querySelectorAll("*")
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement
      const computedStyle = window.getComputedStyle(htmlEl)
      const originalColor = htmlEl.style.color
      
      // Store original style
      originalStyles.push({
        element: htmlEl,
        styles: { color: originalColor || "" }
      })
      
      // Change text colors to black if they're white/light colored
      const color = computedStyle.color
      if (color && color !== "rgba(0, 0, 0, 0)" && color !== "transparent") {
        // Check if color is white or light (for dark theme text)
        const rgb = color.match(/\d+/g)
        if (rgb && rgb.length >= 3) {
          const r = parseInt(rgb[0])
          const g = parseInt(rgb[1])
          const b = parseInt(rgb[2])
          // If it's a light color (white/light gray), make it black
          if (r > 200 || g > 200 || b > 200) {
            htmlEl.style.color = "#000000"
          }
        }
      }
      
      // Handle Tailwind text-white classes
      if (htmlEl.classList.contains("text-white") || 
          htmlEl.classList.contains("text-white/80") || 
          htmlEl.classList.contains("text-white/60") ||
          htmlEl.classList.contains("text-white/70") ||
          htmlEl.classList.contains("text-white/40")) {
        htmlEl.style.color = "#000000"
      }
    })
    
    // Store and set background
    const originalBg = originalNode.style.backgroundColor
    originalStyles.push({
      element: originalNode,
      styles: { backgroundColor: originalBg || "" }
    })
    originalNode.style.backgroundColor = "#ffffff"
    
    // Also change border colors to be visible on white
    const borderElements = originalNode.querySelectorAll("[class*='border-white']")
    borderElements.forEach((el) => {
      const htmlEl = el as HTMLElement
      const borderColor = htmlEl.style.borderColor || ""
      originalStyles.push({
        element: htmlEl,
        styles: { borderColor: borderColor || "" }
      })
      htmlEl.style.borderColor = "#e5e5e5" // Light gray border
    })
    
    try {
      // Wait for fonts to load and styles to apply
      await document.fonts.ready
      await new Promise(resolve => setTimeout(resolve, 150))
      
      // Use higher pixel ratio for better text quality (minimum 3x for crisp text)
      const pixelRatio = Math.max(window.devicePixelRatio || 2, 3)
      
      // Ensure text rendering is optimized
      ;(originalNode.style as any).webkitFontSmoothing = "antialiased"
      ;(originalNode.style as any).mozOsxFontSmoothing = "grayscale"
      originalNode.style.textRendering = "optimizeLegibility"
      
      const dataUrl = await toPng(originalNode, {
        cacheBust: true,
        backgroundColor: "#ffffff", // Always use white background for PNG
        pixelRatio: pixelRatio,
      })
      
      // Restore original styles including text rendering
      ;(originalNode.style as any).webkitFontSmoothing = ""
      ;(originalNode.style as any).mozOsxFontSmoothing = ""
      originalNode.style.textRendering = ""
      
      originalStyles.forEach(({ element, styles }) => {
        Object.keys(styles).forEach(key => {
          if (styles[key]) {
            (element.style as any)[key] = styles[key]
          } else {
            (element.style as any)[key] = ""
          }
        })
      })
      
      return dataUrl
    } catch (error) {
      // Restore original styles on error
      originalStyles.forEach(({ element, styles }) => {
        Object.keys(styles).forEach(key => {
          if (styles[key]) {
            (element.style as any)[key] = styles[key]
          } else {
            (element.style as any)[key] = ""
          }
        })
      })
      console.error("Error generating PNG:", error)
      throw error
    }
  }, [])

  const handleCopyPreview = useCallback(async () => {
    try {
      const dataUrl = await generatePreviewPng()
      if (!dataUrl) {
        throw new Error("Preview unavailable")
      }

      // Convert data URL to blob
      const response = await fetch(dataUrl)
      const blob = await response.blob()
      
      // Ensure blob is PNG type
      const pngBlob = blob.type === "image/png" 
        ? blob 
        : new Blob([blob], { type: "image/png" })

      // Check if Clipboard API supports images
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        "write" in navigator.clipboard &&
        typeof window !== "undefined" &&
        "ClipboardItem" in window
      ) {
        try {
          // Create ClipboardItem with PNG blob
          const item = new ClipboardItem({ "image/png": pngBlob })
          await navigator.clipboard.write([item])
          toast({ 
            title: "Copied", 
            description: "Invoice copied as PNG to clipboard. Ready to paste." 
          })
        } catch (clipboardError) {
          console.error("Clipboard write error:", clipboardError)
          // Fallback: download if clipboard fails
          const url = URL.createObjectURL(pngBlob)
          const link = document.createElement("a")
          link.href = url
          link.download = `Invoice-${previewNumber}.png`
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
          toast({
            title: "Downloaded",
            description: "Invoice saved as PNG (clipboard not available).",
          })
        }
      } else {
        // Fallback: download if Clipboard API not supported
        const url = URL.createObjectURL(pngBlob)
        const link = document.createElement("a")
        link.href = url
        link.download = `Invoice-${previewNumber}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        toast({
          title: "Downloaded",
          description: "Invoice saved as PNG (clipboard not supported).",
        })
      }
    } catch (error) {
      console.error("Failed to copy preview", error)
      toast({
        title: "Copy failed",
        description: error instanceof Error ? error.message : "Unable to copy invoice as image. Try downloading instead.",
        variant: "destructive",
      })
    }
  }, [generatePreviewPng, toast, previewNumber])

  const handleDownloadPreview = useCallback(async () => {
    try {
      const dataUrl = await generatePreviewPng()
      if (!dataUrl) {
        throw new Error("Preview unavailable")
      }
      const link = document.createElement("a")
      link.href = dataUrl
      link.download = `Invoice-${previewNumber}.png`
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
        invoiceNumber: previewNumber,
        issueDate: formData.issueDate,
        modeOfPayment: formData.modeOfPayment,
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

    window.addEventListener("invoice-preview:copy", handleCopyEvent)
    window.addEventListener("invoice-preview:download", handleDownloadEvent)
    window.addEventListener("invoice-preview:print", handlePrintEvent)

    return () => {
      window.removeEventListener("invoice-preview:copy", handleCopyEvent)
      window.removeEventListener("invoice-preview:download", handleDownloadEvent)
      window.removeEventListener("invoice-preview:print", handlePrintEvent)
    }
  }, [handleCopyPreview, handleDownloadPreview, handlePrintPreview])

  return (
    <aside className="lg:sticky lg:top-10 max-h-[calc(100vh-80px)] overflow-y-auto pr-2 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400">
      <div
        ref={previewRef}
        id="invoice-preview-pane"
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

        {/* Invoice and Bill No Section */}
        <div className="border-t-2 border-gray-400 pt-3 pb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-lg font-bold text-gray-900">Invoice</span>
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
              <p className="ml-2">Mode of payment : {formData.modeOfPayment?.trim() || "—"}</p>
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
                <td className="py-3 text-left font-bold text-lg text-gray-900">TOTAL</td>
                <td className="py-3 text-right font-bold text-lg text-gray-900">{formatCurrency(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        
        {/* In Words Section */}
        <div className="border-t-2 border-gray-400 mt-3 pt-3">
          <p className="text-xs text-gray-700">In Words : {total === 0 ? "Zero Only" : numberToWords(total)}</p>
        </div>

        {/* Notes Section */}
        {formData.notes?.trim() ? (
          <div className="border-t border-gray-200 mt-3 pt-3">
            <p className="text-xs text-gray-700">
              Notes : <span className="text-gray-900">{formData.notes.trim()}</span>
            </p>
          </div>
        ) : null}

        {/* Signature Section */}
        <div className="mt-6 flex justify-end">
          <div className="text-right">
            <p className="text-xs text-gray-700 mb-2">Signature</p>
            <div className="border-t border-gray-400 w-32" />
          </div>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs font-medium text-gray-600">Thank You For Visiting!</p>

      </div>
    </aside>
  )
}


