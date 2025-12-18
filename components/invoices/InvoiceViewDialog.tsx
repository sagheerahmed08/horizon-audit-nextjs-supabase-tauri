"use client"

import Image from "next/image"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, formatDisplayDate, numberToWords } from "@/lib/invoices/utils"
import { generatePrintHTML, openPrintDialog } from "@/lib/invoices/print-utils"
import type { InvoiceRecord, OrganizationSettings } from "@/lib/invoices/types"
import { ArrowLeftIcon, PrintIcon, EditIcon } from "./icons"
import { Copy, Check } from "lucide-react"
import { useState, useRef } from "react"

interface Client {
  id: number
  name: string
  address?: string
  email?: string
  phone?: string
}

interface InvoiceViewDialogProps {
  invoice: InvoiceRecord | null
  open: boolean
  onClose: () => void
  onEdit: (invoice: InvoiceRecord) => void
  orgSettings: OrganizationSettings
  clients: Client[]
  usernameLookup: Map<string, string>
  onCopy?: (invoice: InvoiceRecord) => void
}

export function InvoiceViewDialog({
  invoice,
  open,
  onClose,
  onEdit,
  orgSettings,
  clients,
  usernameLookup,
  onCopy,
}: InvoiceViewDialogProps) {
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)
  const invoiceContentRef = useRef<HTMLDivElement>(null)
  if (!invoice) return null

  const viewClient = clients.find((c) => c.id === invoice.clientId)
  const viewCreatorUsername = invoice.createdBy && invoice.createdBy !== "unknown" ? invoice.createdBy : null
  const viewCreator = viewCreatorUsername ? usernameLookup.get(viewCreatorUsername) || viewCreatorUsername : "Unknown"

  const issueDateDisplay = formatDisplayDate(invoice.createdDate)
  const inWords = invoice.amount === 0 ? "Zero Only" : numberToWords(invoice.amount)
  const clientAddress = viewClient?.address || "N/A"
  const clientPhone = viewClient?.phone || "N/A"
  const clientEmail = viewClient?.email || "N/A"
  const notesDisplay = invoice.notes?.trim() ? invoice.notes : "—"

  const handlePrint = () => {
    const htmlContent = generatePrintHTML({
      invoiceNumber: invoice.number,
      issueDate: invoice.createdDate,
      selectedClient: viewClient
        ? {
            name: viewClient.name,
            address: viewClient.address,
            phone: viewClient.phone,
          }
        : undefined,
      modeOfPayment: invoice.modeOfPayment,
      items: invoice.items,
      orgSettings,
      previewNumber: invoice.number,
    })
    try {
      openPrintDialog(htmlContent)
      toast({
        title: "Print dialog opened",
        description: "Select your printer settings.",
      })
    } catch (error) {
      console.error("Failed to print invoice", error)
      toast({
        title: "Print failed",
        description: "Unable to open the print dialogue.",
        variant: "destructive",
      })
    }
  }

  const handleEdit = () => {
    onClose()
    setTimeout(() => onEdit(invoice), 50)
  }

  const handleCopy = async () => {
    if (onCopy) {
      onCopy(invoice)
      return
    }

    // Default copy functionality - copy invoice as PNG image
    try {
      if (!invoiceContentRef.current) {
        toast({
          title: "Copy failed",
          description: "Unable to capture invoice content.",
          variant: "destructive",
        })
        return
      }

      // Use html-to-image for better reliability (same as InvoicePreview)
      const { toPng } = await import("html-to-image")
      
      // Temporarily modify the original element's styles for capture
      const originalElement = invoiceContentRef.current
      const originalStyles: { element: HTMLElement; styles: { [key: string]: string } }[] = []
      
      // Store original styles and apply white background with black text
      const allElements = originalElement.querySelectorAll("*")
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
      const originalBg = originalElement.style.backgroundColor
      originalStyles.push({
        element: originalElement,
        styles: { backgroundColor: originalBg || "" }
      })
      originalElement.style.backgroundColor = "#ffffff"
      
      // Also change border colors to be visible on white
      const borderElements = originalElement.querySelectorAll("[class*='border-white']")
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
        
        // Generate PNG data URL with white background and black text
        // Use higher pixel ratio for better text quality (minimum 3x for crisp text)
        const pixelRatio = Math.max(window.devicePixelRatio || 2, 3)
        
        // Ensure text rendering is optimized
        ;(originalElement.style as any).webkitFontSmoothing = "antialiased"
        ;(originalElement.style as any).mozOsxFontSmoothing = "grayscale"
        originalElement.style.textRendering = "optimizeLegibility"
        
        const dataUrl = await toPng(originalElement, {
          cacheBust: true,
          backgroundColor: "#ffffff",
          pixelRatio: pixelRatio,
        })
        
        // Restore original styles including text rendering
        ;(originalElement.style as any).webkitFontSmoothing = ""
        ;(originalElement.style as any).mozOsxFontSmoothing = ""
        originalElement.style.textRendering = ""
        
        originalStyles.forEach(({ element, styles }) => {
          Object.keys(styles).forEach(key => {
            if (styles[key]) {
              (element.style as any)[key] = styles[key]
            } else {
              (element.style as any)[key] = ""
            }
          })
        })
        
        // Convert data URL to blob
        const response = await fetch(dataUrl)
        const blob = await response.blob()

        // Ensure blob is PNG type
        const pngBlob = blob.type === "image/png" 
          ? blob 
          : new Blob([blob], { type: "image/png" })

        // Check if Clipboard API is available
        if (
          typeof navigator !== "undefined" &&
          navigator.clipboard &&
          "write" in navigator.clipboard &&
          typeof window !== "undefined" &&
          "ClipboardItem" in window
        ) {
          try {
            // Copy image to clipboard
            const item = new ClipboardItem({ "image/png": pngBlob })
            await navigator.clipboard.write([item])
            
            setCopied(true)
            toast({
              title: "Copied",
              description: "Invoice copied as PNG to clipboard.",
            })
            setTimeout(() => setCopied(false), 2000)
          } catch (clipboardError) {
            // Fallback: download the image if clipboard API fails
            console.error("Clipboard API error:", clipboardError)
            const url = URL.createObjectURL(pngBlob)
            const link = document.createElement("a")
            link.href = url
            link.download = `invoice-${invoice.number}.png`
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
          link.download = `invoice-${invoice.number}.png`
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
          
          toast({
            title: "Downloaded",
            description: "Invoice saved as PNG (clipboard not supported).",
          })
        }
      } catch (cloneError) {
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
        throw cloneError
      }
    } catch (error) {
      console.error("Failed to copy invoice:", error)
      const errorMessage = error instanceof Error ? error.message : "Unknown error"
      console.error("Error details:", { errorMessage, error })
      
      toast({
        title: "Copy failed",
        description: errorMessage.includes("blob") 
          ? "Unable to create image. Please try again."
          : errorMessage.includes("canvas") 
          ? "Unable to capture invoice. Please try again."
          : "Unable to copy invoice as image. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#050505] text-white border-0 w-screen max-w-none h-screen max-h-none flex flex-col p-0 gap-0 m-0 rounded-none">
        <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 text-white">
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0 shrink-0 hover:bg-white/10 text-white" aria-label="Back">
              <ArrowLeftIcon />
            </Button>
            <DialogTitle className="text-xl sm:text-2xl font-semibold flex-1 text-white">Invoice #{invoice.number}</DialogTitle>
            <Button variant="outline" size="sm" onClick={handlePrint} className="shrink-0 bg-transparent text-white border-white/30 hover:bg-white/10">
              <PrintIcon />
              <span className="ml-2 hidden sm:inline">Print</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopy}
              className="shrink-0 bg-transparent text-white border-white/30 hover:bg-white/10"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span className="ml-2 hidden sm:inline">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span className="ml-2 hidden sm:inline">Copy</span>
                </>
              )}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEdit}
              className="shrink-0 bg-transparent text-white border-white/30 hover:bg-white/10"
            >
              <EditIcon />
              <span className="ml-2 hidden sm:inline">Edit</span>
            </Button>
          </div>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-[#050505] text-white">
          <div ref={invoiceContentRef} className="max-w-3xl mx-auto rounded-2xl border border-white/10 bg-[#0b0b0b] p-5 sm:p-8 md:p-10 shadow-2xl space-y-6">
            {/* Logo + contact */}
            <div className="text-center space-y-3">
              <div className="flex justify-center">
                <Image src="/Logo.png" alt={orgSettings.orgName || "Kathir Associates"} width={220} height={64} priority className="h-16 w-auto object-contain" />
              </div>
              <div className="text-xs sm:text-sm font-medium text-white/80 space-y-1">
                <p className="uppercase tracking-wide">{orgSettings.address || "22nd, Chinna Kannu Chetty Street, Karaikal, Puducherry 609602"}</p>
                <p className="text-white/80">Email: {orgSettings.email || "Kathirassociates@gmail.com"}</p>
                <p className="text-white/80">Contact us : {orgSettings.phone || "+91 9123580430"}</p>
              </div>
            </div>

            <div className="border-y border-white/20 py-4 space-y-2">
              <div className="flex items-center justify-between text-white uppercase text-lg font-semibold tracking-wide">
            <span>Invoice</span>
            <span className="text-sm normal-case font-medium">Bill No : {invoice.number}</span>
              </div>
              <div className="pt-2 text-xs sm:text-sm text-white/80 leading-relaxed">
                <p>Date : {issueDateDisplay}</p>
                <div className="mt-3 space-y-1">
                  <p className="font-semibold text-white">Client detail :</p>
                  <p className="ml-2 capitalize">Name : {viewClient?.name || invoice.client}</p>
                  <p className="ml-2">Address : {clientAddress}</p>
                  <p className="ml-2">Phone number : {clientPhone}</p>
                  <p className="ml-2">Email : {clientEmail}</p>
                  <p className="ml-2">Mode of payment : {invoice.modeOfPayment || "—"}</p>
                </div>
              </div>
            </div>

            <div>
              <table className="w-full text-xs sm:text-sm text-white">
                <thead>
                  <tr className="border-b border-white/30">
                    <th className="text-left py-3 font-semibold tracking-wide uppercase">Item Name</th>
                    <th className="text-right py-3 font-semibold tracking-wide uppercase">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.length === 0 ? (
                    <tr>
                      <td className="py-6 text-center text-white/60" colSpan={2}>
                        No items
                      </td>
                    </tr>
                  ) : (
                    invoice.items.map((item) => (
                      <tr key={item.id} className="border-b border-white/10">
                        <td className="py-3">
                          <div className="font-medium">{item.description}</div>
                          {item.period && <div className="text-[11px] text-white/60 mt-1">{item.period}</div>}
                        </td>
                        <td className="py-3 text-right font-semibold">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))
                  )}
                  <tr>
                    <td className="py-3 text-left text-base sm:text-lg font-bold uppercase">TOTAL</td>
                    <td className="py-3 text-right text-base sm:text-lg font-bold">{formatCurrency(invoice.amount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="border-t border-white/20 pt-4">
              <p className="text-xs sm:text-sm text-white/80">
                In Words : <span className="text-white">{inWords}</span>
              </p>
            </div>

            <div className="border-t border-white/20 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs sm:text-sm text-white/80">
              <div>
              </div>
              <div className="text-right">
                <p className="mb-2">Signature</p>
                <div className="border-t border-white/40 w-32 ml-auto" />
              </div>
            </div>
            <div className="border-t border-white/20 pt-4 text-xs sm:text-sm text-white/80">
              <p className="font-semibold text-white mb-1">Notes</p>
              <p className="whitespace-pre-line">{notesDisplay}</p>
            </div>
            <p className="text-center text-xs font-medium text-white/70 pt-6 border-t border-white/20">Thank You For Visiting!</p>
          </div>
        </div>
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-white/10 flex justify-end shrink-0 bg-[#050505]">
          <Button variant="outline" onClick={onClose} className="h-9 sm:h-10 bg-transparent text-white border-white/30 hover:bg-white/10">
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}




