"use client"

import Image from "next/image"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { formatCurrency, formatDisplayDate, numberToWords } from "@/lib/quotations/utils"
import { generatePrintHTML, openPrintDialog } from "@/lib/quotations/print-utils"
import { ArrowLeftIcon, PrintIcon, EditIcon } from "./icons"

type QuotationRecord = import("@/lib/quotations/types").QuotationRecord
type OrganizationSettings = import("@/lib/quotations/types").OrganizationSettings

interface Client {
  id: number
  name: string
  address?: string
  email?: string
  phone?: string
}

interface QuotationViewDialogProps {
  quotation: QuotationRecord | null
  open: boolean
  onClose: () => void
  onEdit: (quotation: QuotationRecord) => void
  orgSettings: OrganizationSettings
  clients: Client[]
  usernameLookup: Map<string, string>
}

export function QuotationViewDialog({
  quotation,
  open,
  onClose,
  onEdit,
  orgSettings,
  clients,
  usernameLookup,
}: QuotationViewDialogProps) {
  const { toast } = useToast()
  if (!quotation) return null

  const viewClient = clients.find((c) => c.id === quotation.clientId)
  const viewCreatorUsername = quotation.createdBy && quotation.createdBy !== "unknown" ? quotation.createdBy : null
  const viewCreator = viewCreatorUsername ? usernameLookup.get(viewCreatorUsername) || viewCreatorUsername : "Unknown"

  const issueDateDisplay = formatDisplayDate(quotation.createdDate)
  const expiryDateDisplay = formatDisplayDate(quotation.expiryDate)
  const inWords = quotation.amount === 0 ? "Zero Only" : numberToWords(quotation.amount)
  const clientAddress = viewClient?.address || "N/A"
  const clientPhone = viewClient?.phone || "N/A"
  const clientEmail = viewClient?.email || "N/A"
  const notesDisplay = quotation.notes?.trim() ? quotation.notes : "—"

  const handlePrint = () => {
    if (!quotation) return
    const htmlContent = generatePrintHTML({
      quotationNumber: quotation.number,
      issueDate: quotation.createdDate,
      selectedClient: viewClient
        ? {
            name: viewClient.name,
            address: viewClient.address,
            phone: viewClient.phone,
          }
        : undefined,
      items: quotation.items,
      orgSettings,
      previewNumber: quotation.number,
    })
    try {
      openPrintDialog(htmlContent)
      toast({
        title: "Print dialog opened",
        description: "Select your printer settings.",
      })
    } catch (error) {
      console.error("Failed to print quotation", error)
      toast({
        title: "Print failed",
        description: "Unable to open the print dialogue.",
        variant: "destructive",
      })
    }
  }

  const handleEdit = () => {
    onClose()
    setTimeout(() => onEdit(quotation), 50)
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#050505] text-white border-0 w-screen max-w-none h-screen max-h-none flex flex-col p-0 gap-0 m-0 rounded-none">
        <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 text-white">
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0 shrink-0 hover:bg-white/10 text-white" aria-label="Back">
              <ArrowLeftIcon />
            </Button>
            <DialogTitle className="text-xl sm:text-2xl font-semibold flex-1 text-white">Quotation #{quotation.number}</DialogTitle>
            <Button variant="outline" size="sm" onClick={handlePrint} className="shrink-0 bg-transparent text-white border-white/30 hover:bg-white/10">
              <PrintIcon />
              <span className="ml-2 hidden sm:inline">Print</span>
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
          <div className="max-w-3xl mx-auto rounded-2xl border border-white/10 bg-[#0b0b0b] p-5 sm:p-8 md:p-10 shadow-2xl space-y-6">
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
                <span>Quote</span>
                <span className="text-sm normal-case font-medium">Bill No : {quotation.number}</span>
              </div>
              <div className="pt-2 text-xs sm:text-sm text-white/80 leading-relaxed">
                <p>Date : {issueDateDisplay}</p>
                <div className="mt-3 space-y-1">
                  <p className="font-semibold text-white">Client detail :</p>
                  <p className="ml-2 capitalize">Name : {viewClient?.name || quotation.client}</p>
                  <p className="ml-2">Address : {clientAddress}</p>
                  <p className="ml-2">Phone number : {clientPhone}</p>
                  <p className="ml-2">Email : {clientEmail}</p>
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
                  {quotation.items.length === 0 ? (
                    <tr>
                      <td className="py-6 text-center text-white/60" colSpan={2}>
                        No items
                      </td>
                    </tr>
                  ) : (
                    quotation.items.map((item) => (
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
                    <td className="py-3 text-left text-base sm:text-lg font-bold uppercase">TOTAL DUE</td>
                    <td className="py-3 text-right text-base sm:text-lg font-bold">{formatCurrency(quotation.amount)}</td>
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
                <p>Issued on: {issueDateDisplay}</p>
                <p>Valid until: {expiryDateDisplay}</p>
                {viewCreator && (
                  <p className="mt-1">
                    Account manager: <span className="text-white">{viewCreator}</span>
                  </p>
                )}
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

